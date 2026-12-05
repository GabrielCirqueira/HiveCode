export type PontoDeSelecao = {
  readonly linha: number
  readonly coluna: number
}

export type EstadoDeSelecao = {
  readonly inicio: PontoDeSelecao
  readonly fim: PontoDeSelecao
}

export type MapaDeLinhas = readonly string[]

function normalizarSelecao(selecao: EstadoDeSelecao): EstadoDeSelecao {
  const { inicio, fim } = selecao
  if (inicio.linha < fim.linha) {
    return selecao
  }
  if (inicio.linha === fim.linha && inicio.coluna <= fim.coluna) {
    return selecao
  }
  return { inicio: fim, fim: inicio }
}

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.max(minimo, Math.min(maximo, valor))
}

export function extrairTextoSelecionado(mapa: MapaDeLinhas, selecao: EstadoDeSelecao): string {
  if (mapa.length === 0) {
    return ''
  }
  const { inicio, fim } = normalizarSelecao(selecao)
  const linhaInicial = limitar(inicio.linha, 0, mapa.length - 1)
  const linhaFinal = limitar(fim.linha, 0, mapa.length - 1)
  const trechos: string[] = []

  for (let i = linhaInicial; i <= linhaFinal; i++) {
    const linha = mapa[i] ?? ''
    const colInicio = i === linhaInicial ? limitar(inicio.coluna, 0, linha.length) : 0
    const colFim = i === linhaFinal ? limitar(fim.coluna, 0, linha.length) : linha.length
    trechos.push(linha.slice(colInicio, colFim).replace(/\s+$/u, ''))
  }

  return trechos.join('\n')
}

export function selecionarPalavraNaLinha(
  mapa: MapaDeLinhas,
  ponto: PontoDeSelecao,
): EstadoDeSelecao | undefined {
  const linha = mapa[ponto.linha]
  if (linha === undefined || linha.length === 0) {
    return undefined
  }
  const indice = limitar(ponto.coluna, 0, linha.length - 1)
  const ehPalavra = (caractere: string) => /[\p{L}\p{N}_-]/u.test(caractere)
  if (!ehPalavra(linha[indice] ?? '')) {
    return {
      inicio: { linha: ponto.linha, coluna: indice },
      fim: { linha: ponto.linha, coluna: indice + 1 },
    }
  }
  let inicio = indice
  let fim = indice + 1
  while (inicio > 0 && ehPalavra(linha[inicio - 1] ?? '')) {
    inicio -= 1
  }
  while (fim < linha.length && ehPalavra(linha[fim] ?? '')) {
    fim += 1
  }
  return {
    inicio: { linha: ponto.linha, coluna: inicio },
    fim: { linha: ponto.linha, coluna: fim },
  }
}

export function selecionarLinhaCompleta(
  mapa: MapaDeLinhas,
  indiceLinha: number,
): EstadoDeSelecao | undefined {
  const linha = mapa[indiceLinha]
  if (linha === undefined) {
    return undefined
  }
  return {
    inicio: { linha: indiceLinha, coluna: 0 },
    fim: { linha: indiceLinha, coluna: linha.length },
  }
}
