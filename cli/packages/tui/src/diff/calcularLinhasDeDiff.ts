export type OperacaoDeLinhaDeDiff =
  | { readonly tipo: 'igual'; readonly texto: string }
  | { readonly tipo: 'removida'; readonly texto: string }
  | { readonly tipo: 'adicionada'; readonly texto: string }

const LIMITE_DE_CELULAS_LCS = 400_000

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

function decidirPassoLcs(
  antigas: readonly string[],
  novas: readonly string[],
  tabela: readonly (readonly number[])[],
  pos: { readonly i: number; readonly j: number },
): { readonly operacao: OperacaoDeLinhaDeDiff; readonly i: number; readonly j: number } {
  const { i, j } = pos
  if (antigas[i] === novas[j]) {
    return { operacao: { tipo: 'igual', texto: antigas[i] ?? '' }, i: i + 1, j: j + 1 }
  }
  if ((tabela[i + 1]?.[j] ?? 0) >= (tabela[i]?.[j + 1] ?? 0)) {
    return { operacao: { tipo: 'removida', texto: antigas[i] ?? '' }, i: i + 1, j }
  }
  return { operacao: { tipo: 'adicionada', texto: novas[j] ?? '' }, i, j: j + 1 }
}

function extrairMioloComLcs(
  antigas: readonly string[],
  novas: readonly string[],
): readonly OperacaoDeLinhaDeDiff[] {
  if (antigas.length * novas.length > LIMITE_DE_CELULAS_LCS) {
    return [
      ...antigas.map((texto): OperacaoDeLinhaDeDiff => ({ tipo: 'removida', texto })),
      ...novas.map((texto): OperacaoDeLinhaDeDiff => ({ tipo: 'adicionada', texto })),
    ]
  }
  const tabela = construirTabelaLcs(antigas, novas)
  const operacoes: OperacaoDeLinhaDeDiff[] = []
  let i = 0
  let j = 0
  while (i < antigas.length && j < novas.length) {
    const passo = decidirPassoLcs(antigas, novas, tabela, { i, j })
    operacoes.push(passo.operacao)
    i = passo.i
    j = passo.j
  }
  anexarRestantes(operacoes, antigas, i, 'removida')
  anexarRestantes(operacoes, novas, j, 'adicionada')
  return operacoes
}

export function extrairOperacoesDeDiff(
  antigas: readonly string[],
  novas: readonly string[],
): readonly OperacaoDeLinhaDeDiff[] {
  let prefixo = 0
  const limiteMin = Math.min(antigas.length, novas.length)
  while (prefixo < limiteMin && antigas[prefixo] === novas[prefixo]) {
    prefixo += 1
  }
  let sufixo = 0
  while (
    sufixo < limiteMin - prefixo &&
    antigas[antigas.length - 1 - sufixo] === novas[novas.length - 1 - sufixo]
  ) {
    sufixo += 1
  }
  const iguaisInicio = antigas
    .slice(0, prefixo)
    .map((texto): OperacaoDeLinhaDeDiff => ({ tipo: 'igual', texto }))
  const miolo = extrairMioloComLcs(
    antigas.slice(prefixo, antigas.length - sufixo),
    novas.slice(prefixo, novas.length - sufixo),
  )
  const iguaisFim = antigas
    .slice(antigas.length - sufixo)
    .map((texto): OperacaoDeLinhaDeDiff => ({ tipo: 'igual', texto }))
  return [...iguaisInicio, ...miolo, ...iguaisFim]
}
