export type OpcoesDeAmbienteSeguro = {
  readonly ambiente: Readonly<Record<string, string | undefined>>
  readonly variaveisBloqueadas?: readonly string[]
  readonly permitir?: readonly string[]
}

const PADROES_SENSIVEIS: readonly RegExp[] = [
  /_API_KEY$/i,
  /_TOKEN$/i,
  /_SECRET$/i,
  /PASSWORD/i,
  /CREDENTIAL/i,
  /^AWS_/i,
  /^GOOGLE_APPLICATION_CREDENTIALS$/i,
  /^GITHUB_TOKEN$/i,
  /^GH_TOKEN$/i,
]

function ehVariavelSensivel(nome: string, bloqueadas: ReadonlySet<string>): boolean {
  if (bloqueadas.has(nome)) {
    return true
  }
  return PADROES_SENSIVEIS.some((padrao) => padrao.test(nome))
}

export function construirAmbienteSeguro(
  opcoes: OpcoesDeAmbienteSeguro,
): Readonly<Record<string, string>> {
  const bloqueadas = new Set(opcoes.variaveisBloqueadas ?? [])
  const permitidas = new Set(opcoes.permitir ?? [])
  const resultado: Record<string, string> = {}

  for (const [chave, valor] of Object.entries(opcoes.ambiente)) {
    if (valor === undefined) {
      continue
    }
    if (permitidas.has(chave) || !ehVariavelSensivel(chave, bloqueadas)) {
      resultado[chave] = valor
    }
  }
  return resultado
}
