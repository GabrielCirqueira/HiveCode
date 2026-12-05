export type OpcoesDeRetomadaCli = {
  readonly continuarMaisRecente: boolean
  readonly retomarTermo?: string
}

function extrairTermoDeRetomada(argumentos: readonly string[]): string | undefined {
  const indice = argumentos.findIndex((arg) => arg === '--retomar' || arg === '-r')
  if (indice === -1) {
    return undefined
  }
  const proximo = argumentos[indice + 1]
  return proximo && !proximo.startsWith('-') ? proximo : undefined
}

export function analisarArgumentosDeRetomada(argumentos: readonly string[]): OpcoesDeRetomadaCli {
  const continuarMaisRecente = argumentos.includes('--continuar') || argumentos.includes('-c')
  const retomarTermo = extrairTermoDeRetomada(argumentos)
  return {
    continuarMaisRecente,
    ...(retomarTermo !== undefined ? { retomarTermo } : {}),
  }
}
