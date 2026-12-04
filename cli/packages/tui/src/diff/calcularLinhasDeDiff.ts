export type OperacaoDeLinhaDeDiff =
  | { readonly tipo: 'igual'; readonly texto: string }
  | { readonly tipo: 'removida'; readonly texto: string }
  | { readonly tipo: 'adicionada'; readonly texto: string }

function preencherLinhaLcs(
  linhaAtual: number[],
  proximaLinha: readonly number[],
  textoAntigo: string | undefined,
  novas: readonly string[],
): void {
  for (let j = novas.length - 1; j >= 0; j -= 1) {
    linhaAtual[j] =
      textoAntigo === novas[j]
        ? (proximaLinha[j + 1] ?? 0) + 1
        : Math.max(proximaLinha[j] ?? 0, linhaAtual[j + 1] ?? 0)
  }
}

function construirTabelaLcs(
  antigas: readonly string[],
  novas: readonly string[],
): readonly (readonly number[])[] {
  const tabela: number[][] = Array.from({ length: antigas.length + 1 }, () =>
    Array<number>(novas.length + 1).fill(0),
  )
  for (let i = antigas.length - 1; i >= 0; i -= 1) {
    const linhaAtual = tabela[i]
    const proximaLinha = tabela[i + 1]
    if (linhaAtual && proximaLinha) {
      preencherLinhaLcs(linhaAtual, proximaLinha, antigas[i], novas)
    }
  }
  return tabela
}

function anexarRestantes(
  operacoes: OperacaoDeLinhaDeDiff[],
  linhas: readonly string[],
  inicio: number,
  tipo: 'removida' | 'adicionada',
): void {
  for (let indice = inicio; indice < linhas.length; indice += 1) {
    operacoes.push({ tipo, texto: linhas[indice] ?? '' })
  }
}

type CursorDeDiff = {
  readonly operacao: OperacaoDeLinhaDeDiff
  readonly proximoI: number
  readonly proximoJ: number
}

function decidirPassoDeDiff(
  antigas: readonly string[],
  novas: readonly string[],
  tabela: readonly (readonly number[])[],
  indices: { readonly i: number; readonly j: number },
): CursorDeDiff {
  const { i, j } = indices
  if (antigas[i] === novas[j]) {
    return {
      operacao: { tipo: 'igual', texto: antigas[i] ?? '' },
      proximoI: i + 1,
      proximoJ: j + 1,
    }
  }
  const removerVence = (tabela[i + 1]?.[j] ?? 0) >= (tabela[i]?.[j + 1] ?? 0)
  if (removerVence) {
    return {
      operacao: { tipo: 'removida', texto: antigas[i] ?? '' },
      proximoI: i + 1,
      proximoJ: j,
    }
  }
  return {
    operacao: { tipo: 'adicionada', texto: novas[j] ?? '' },
    proximoI: i,
    proximoJ: j + 1,
  }
}

export function extrairOperacoesDeDiff(
  antigas: readonly string[],
  novas: readonly string[],
): readonly OperacaoDeLinhaDeDiff[] {
  const tabela = construirTabelaLcs(antigas, novas)
  const operacoes: OperacaoDeLinhaDeDiff[] = []
  let i = 0
  let j = 0
  while (i < antigas.length && j < novas.length) {
    const passo = decidirPassoDeDiff(antigas, novas, tabela, { i, j })
    operacoes.push(passo.operacao)
    i = passo.proximoI
    j = passo.proximoJ
  }
  anexarRestantes(operacoes, antigas, i, 'removida')
  anexarRestantes(operacoes, novas, j, 'adicionada')
  return operacoes
}
