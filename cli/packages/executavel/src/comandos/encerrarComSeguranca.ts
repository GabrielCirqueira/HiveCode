export const SEQUENCIA_RESTAURAR_TERMINAL =
  '\u001b[?1000l\u001b[?1002l\u001b[?1003l\u001b[?1006l\u001b[?25h\u001b[?1049l'

export type MotivoDeEncerramento =
  | 'normal'
  | 'SIGINT'
  | 'SIGTERM'
  | 'SIGHUP'
  | 'uncaughtException'
  | 'unhandledRejection'

export type DependenciasDeEncerramentoSeguro = {
  readonly interromperExecucao: () => void
  readonly salvarSessoes: () => Promise<void>
  readonly restaurarTerminal: () => void
  readonly obterSessaoParaRetomar: () => string | undefined
  readonly escreverSaida: (texto: string) => void
  readonly encerrarAplicacao: () => void
  readonly finalizarProcesso?: (codigo: number) => void
}

export function codigoDeSaidaParaMotivo(motivo: MotivoDeEncerramento): number {
  switch (motivo) {
    case 'normal':
      return 0
    case 'SIGINT':
      return 130
    case 'SIGTERM':
      return 143
    case 'SIGHUP':
      return 129
    case 'uncaughtException':
    case 'unhandledRejection':
      return 1
  }
}

export function criarEncerradorSeguro(
  dependencias: DependenciasDeEncerramentoSeguro,
): (motivo: MotivoDeEncerramento) => Promise<number> {
  let emAndamento: Promise<number> | undefined

  return async (motivo: MotivoDeEncerramento): Promise<number> => {
    if (emAndamento) {
      return await emAndamento
    }
    emAndamento = executarEncerramento(dependencias, motivo)
    return await emAndamento
  }
}

async function executarEncerramento(
  dependencias: DependenciasDeEncerramentoSeguro,
  motivo: MotivoDeEncerramento,
): Promise<number> {
  try {
    dependencias.interromperExecucao()
  } catch {
    void 0
  }
  try {
    await dependencias.salvarSessoes()
  } catch {
    void 0
  }
  try {
    dependencias.restaurarTerminal()
  } catch {
    void 0
  }
  const sessaoId = dependencias.obterSessaoParaRetomar()
  if (sessaoId) {
    dependencias.escreverSaida(`\nPara retomar: hivecode --retomar ${sessaoId} (ou hivecode -c)\n`)
  }
  try {
    dependencias.encerrarAplicacao()
  } catch {
    void 0
  }
  const codigo = codigoDeSaidaParaMotivo(motivo)
  if (motivo !== 'normal') {
    dependencias.finalizarProcesso?.(codigo)
  }
  return codigo
}

export function instalarSinaisDeEncerramento(
  encerrar: (motivo: MotivoDeEncerramento) => Promise<number>,
): () => void {
  const pares: readonly (readonly [
    NodeJS.Signals | 'uncaughtException' | 'unhandledRejection',
    MotivoDeEncerramento,
  ])[] = [
    ['SIGINT', 'SIGINT'],
    ['SIGTERM', 'SIGTERM'],
    ['SIGHUP', 'SIGHUP'],
    ['uncaughtException', 'uncaughtException'],
    ['unhandledRejection', 'unhandledRejection'],
  ]
  const ouvintes = pares.map(([evento, motivo]) => {
    const fn = () => void encerrar(motivo)
    process.on(evento, fn)
    return [evento, fn] as const
  })
  return () => {
    for (const [evento, fn] of ouvintes) {
      process.off(evento, fn)
    }
  }
}
