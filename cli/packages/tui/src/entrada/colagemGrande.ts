import type { EstadoDaEntrada } from '@tui/entrada/EstadoDaEntrada'
import { inserirTextoNoCursor } from '@tui/entrada/editarTexto'

const LIMITE_DE_LINHAS_DA_COLAGEM = 6
const LIMITE_DE_CARACTERES_DA_COLAGEM = 600

function normalizarQuebras(conteudo: string): string {
  return conteudo.replace(/\r\n?/g, '\n')
}

function ehColagemGrande(conteudo: string): boolean {
  const linhas = conteudo.split('\n').length
  return linhas > LIMITE_DE_LINHAS_DA_COLAGEM || conteudo.length > LIMITE_DE_CARACTERES_DA_COLAGEM
}

export function colarNaEntrada(estado: EstadoDaEntrada, bruto: string): EstadoDaEntrada {
  const conteudo = normalizarQuebras(bruto)
  if (conteudo.length === 0) {
    return estado
  }
  if (!ehColagemGrande(conteudo)) {
    return inserirTextoNoCursor(estado, conteudo)
  }
  const linhas = conteudo.split('\n').length
  const marcador = `[colado #${estado.proximaColagem}: ${linhas} linhas]`
  const comTexto = inserirTextoNoCursor(estado, marcador)
  return {
    ...comTexto,
    colagens: [...estado.colagens, { marcador, conteudo }],
    proximaColagem: estado.proximaColagem + 1,
  }
}

export function expandirColagens(estado: EstadoDaEntrada): string {
  return estado.colagens.reduce(
    (texto, colagem) => texto.replace(colagem.marcador, () => colagem.conteudo),
    estado.texto,
  )
}
