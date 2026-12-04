type TipoDeSugestao = 'comando' | 'arquivo'

export type SugestaoDeEntrada = {
  readonly id: string
  readonly tipo: TipoDeSugestao
  readonly rotulo: string
  readonly descricao: string
  readonly textoParaInserir: string
}

export type GatilhoDeSugestao = {
  readonly tipo: TipoDeSugestao
  readonly consulta: string
  readonly inicio: number
  readonly fim: number
}

type ColagemGrande = {
  readonly marcador: string
  readonly conteudo: string
}

export type EstadoDaEntrada = {
  readonly texto: string
  readonly cursor: number
  readonly historico: readonly string[]
  readonly posicaoNoHistorico: number | null
  readonly rascunho: string
  readonly colagens: readonly ColagemGrande[]
  readonly proximaColagem: number
  readonly sugestoes: readonly SugestaoDeEntrada[]
  readonly indiceDaSugestao: number
}

export type PosicaoDoCursor = {
  readonly linha: number
  readonly coluna: number
}

export function criarEstadoDaEntrada(): EstadoDaEntrada {
  return {
    texto: '',
    cursor: 0,
    historico: [],
    posicaoNoHistorico: null,
    rascunho: '',
    colagens: [],
    proximaColagem: 1,
    sugestoes: [],
    indiceDaSugestao: 0,
  }
}

export function localizarCursor(texto: string, cursor: number): PosicaoDoCursor {
  const antes = texto.slice(0, cursor).split('\n')
  return { linha: antes.length - 1, coluna: antes[antes.length - 1]?.length ?? 0 }
}

export function contarLinhasDoTexto(texto: string): number {
  return texto.split('\n').length
}
