import { expandirColagens } from '@tui/entrada/colagemGrande'
import type { EstadoDaEntrada } from '@tui/entrada/EstadoDaEntrada'

export type EnvioPreparado = {
  readonly texto: string
  readonly exibicao: string
}

export function prepararEnvioDaEntrada(estado: EstadoDaEntrada): EnvioPreparado | undefined {
  const texto = expandirColagens(estado).trim()
  if (texto.length === 0) {
    return undefined
  }
  return { texto, exibicao: estado.texto.trim() }
}
