import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'

export type NivelDeLog = 'depuracao' | 'info' | 'aviso' | 'erro'

export type EntradaDeLog = {
  readonly nivel: NivelDeLog
  readonly ocorridoEmUtc: string
  readonly sessaoId: string
  readonly mensagem: string
  readonly contexto?: Readonly<Record<string, unknown>>
}

const PESO_DO_NIVEL: Readonly<Record<NivelDeLog, number>> = {
  depuracao: 10,
  info: 20,
  aviso: 30,
  erro: 40,
}

const CAMPOS_DE_CONVERSA_OMITIDOS = new Set([
  'conteudo',
  'mensagens',
  'prompt',
  'resposta',
  'conversa',
])

export function deveRegistrarNivel(nivel: NivelDeLog, nivelMinimo: NivelDeLog): boolean {
  return PESO_DO_NIVEL[nivel] >= PESO_DO_NIVEL[nivelMinimo]
}

function sanitizarValorDeLog(valor: unknown, segredos: readonly string[]): unknown {
  if (typeof valor === 'string') {
    return ocultarSegredos(valor, segredos)
  }
  if (Array.isArray(valor)) {
    return valor.map((item) => sanitizarValorDeLog(item, segredos))
  }
  if (valor !== null && typeof valor === 'object') {
    return sanitizarContextoDeLog(valor as Record<string, unknown>, segredos)
  }
  return valor
}

function sanitizarContextoDeLog(
  contexto: Readonly<Record<string, unknown>>,
  segredos: readonly string[],
): Readonly<Record<string, unknown>> {
  const resultado: Record<string, unknown> = {}
  for (const [chave, valor] of Object.entries(contexto)) {
    if (CAMPOS_DE_CONVERSA_OMITIDOS.has(chave.toLowerCase())) {
      resultado[chave] = '[OMITIDO]'
      continue
    }
    resultado[chave] = sanitizarValorDeLog(valor, segredos)
  }
  return resultado
}

export function sanitizarEntradaDeLog(
  entrada: EntradaDeLog,
  segredos: readonly string[],
): EntradaDeLog {
  const base: EntradaDeLog = {
    nivel: entrada.nivel,
    ocorridoEmUtc: entrada.ocorridoEmUtc,
    sessaoId: entrada.sessaoId,
    mensagem: ocultarSegredos(entrada.mensagem, segredos),
  }
  if (entrada.contexto === undefined) {
    return base
  }
  return {
    ...base,
    contexto: sanitizarContextoDeLog(entrada.contexto, segredos),
  }
}
