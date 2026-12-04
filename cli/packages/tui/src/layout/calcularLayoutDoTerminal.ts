export type DimensoesDoTerminal = {
  readonly largura: number
  readonly altura: number
}

export type LayoutDoTerminal = {
  readonly largura: number
  readonly altura: number
  readonly alturaCabecalho: number
  readonly alturaConversa: number
  readonly alturaEntrada: number
  readonly alturaStatus: number
  readonly modoCompacto: boolean
  readonly mostrarAtalhos: boolean
}

const LARGURA_MINIMA = 20
const ALTURA_MINIMA = 8
const LIMIAR_LARGURA_COMPACTA = 68
const LIMIAR_ALTURA_COMPACTA = 16
const LIMIAR_ATALHOS = 80

export function calcularLayoutDoTerminal(dimensoes: DimensoesDoTerminal): LayoutDoTerminal {
  const largura = Math.max(LARGURA_MINIMA, Math.floor(dimensoes.largura))
  const altura = Math.max(ALTURA_MINIMA, Math.floor(dimensoes.altura))
  const modoCompacto = largura < LIMIAR_LARGURA_COMPACTA || altura < LIMIAR_ALTURA_COMPACTA
  const alturaCabecalho = modoCompacto ? 1 : 2
  const alturaEntrada = 3
  const alturaStatus = 1
  const alturaConversa = Math.max(2, altura - alturaCabecalho - alturaEntrada - alturaStatus)

  return {
    largura,
    altura,
    alturaCabecalho,
    alturaConversa,
    alturaEntrada,
    alturaStatus,
    modoCompacto,
    mostrarAtalhos: largura >= LIMIAR_ATALHOS,
  }
}
