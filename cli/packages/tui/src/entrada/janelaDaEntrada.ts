import { localizarCursor } from '@tui/entrada/EstadoDaEntrada'

export type LinhaVisivelDaEntrada = {
  readonly id: string
  readonly antes: string
  readonly sobCursor: string | undefined
  readonly depois: string
}

function calcularJanelaDeLinhas(
  totalDeLinhas: number,
  linhaDoCursor: number,
  maximo: number,
): { readonly inicio: number; readonly fim: number } {
  const inicio = Math.max(0, Math.min(linhaDoCursor - maximo + 1, totalDeLinhas - maximo))
  return { inicio, fim: Math.min(totalDeLinhas, inicio + maximo) }
}

export function montarLinhasVisiveisDaEntrada(
  texto: string,
  cursor: number,
  maximo: number,
): readonly LinhaVisivelDaEntrada[] {
  const linhas = texto.split('\n')
  const posicao = localizarCursor(texto, cursor)
  const janela = calcularJanelaDeLinhas(linhas.length, posicao.linha, maximo)
  return linhas.slice(janela.inicio, janela.fim).map((linha, deslocamento) => {
    const numero = janela.inicio + deslocamento
    if (numero !== posicao.linha) {
      return { id: `entrada-${numero}`, antes: linha, sobCursor: undefined, depois: '' }
    }
    return {
      id: `entrada-${numero}`,
      antes: linha.slice(0, posicao.coluna),
      sobCursor: linha.slice(posicao.coluna, posicao.coluna + 1) || ' ',
      depois: linha.slice(posicao.coluna + 1),
    }
  })
}
