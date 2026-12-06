export type DimensoesDoTerminal = {
  readonly largura: number
  readonly altura: number
  readonly linhasDaEntrada?: number
  readonly linhasDeSugestoes?: number
  readonly painelAberto?: boolean
  readonly aprovacaoVisivel?: boolean
}

export type LayoutDoTerminal = {
  readonly largura: number
  readonly altura: number
  readonly alturaCabecalho: number
  readonly alturaAbas: number
  readonly alturaConversa: number
  readonly alturaEntrada: number
  readonly linhasVisiveisDaEntrada: number
  readonly alturaSugestoes: number
  readonly alturaStatus: number
  readonly larguraPainel: number
  readonly larguraConversa: number
  readonly painelVisivel: boolean
  readonly modoCompacto: boolean
  readonly mostrarAtalhos: boolean
}

const LARGURA_MINIMA = 20
const ALTURA_MINIMA = 8
const LIMIAR_LARGURA_COMPACTA = 68
const LIMIAR_ALTURA_COMPACTA = 16
const LIMIAR_ATALHOS = 80
const LIMIAR_PAINEL = 96
const LARGURA_PAINEL = 34
const LIMITE_DE_LINHAS_DA_ENTRADA = 6
const BORDAS_DA_ENTRADA = 2

function calcularLinhasVisiveisDaEntrada(linhas: number, altura: number): number {
  const limite = Math.max(1, Math.min(LIMITE_DE_LINHAS_DA_ENTRADA, Math.floor(altura / 4)))
  return Math.min(Math.max(1, linhas), limite)
}

export function calcularLayoutDoTerminal(dimensoes: DimensoesDoTerminal): LayoutDoTerminal {
  const largura = Math.max(LARGURA_MINIMA, Math.floor(dimensoes.largura))
  const altura = Math.max(ALTURA_MINIMA, Math.floor(dimensoes.altura))
  const modoCompacto = largura < LIMIAR_LARGURA_COMPACTA || altura < LIMIAR_ALTURA_COMPACTA
  const painelVisivel = Boolean(dimensoes.painelAberto) && !modoCompacto && largura >= LIMIAR_PAINEL
  const larguraPainel = painelVisivel ? Math.min(LARGURA_PAINEL, Math.floor(largura / 3)) : 0
  const alturaCabecalho = modoCompacto ? 1 : 2
  const alturaAbas = 1
  const linhasVisiveisDaEntrada = calcularLinhasVisiveisDaEntrada(
    dimensoes.linhasDaEntrada ?? 1,
    altura,
  )
  const alturaEntrada = linhasVisiveisDaEntrada + BORDAS_DA_ENTRADA
  const alturaSugestoes = Math.max(0, Math.floor(dimensoes.linhasDeSugestoes ?? 0))
  const alturaAprovacao = dimensoes.aprovacaoVisivel ? 5 : 0
  const alturaStatus = 1
  const ocupadoPelosFixos =
    alturaCabecalho + alturaAbas + alturaEntrada + alturaStatus + alturaSugestoes + alturaAprovacao

  return {
    largura,
    altura,
    alturaCabecalho,
    alturaAbas,
    alturaConversa: Math.max(2, altura - ocupadoPelosFixos),
    alturaEntrada,
    linhasVisiveisDaEntrada,
    alturaSugestoes,
    alturaStatus,
    larguraPainel,
    larguraConversa: Math.max(20, largura - larguraPainel),
    painelVisivel,
    modoCompacto,
    mostrarAtalhos: largura >= LIMIAR_ATALHOS,
  }
}
