export type PlanoProvedor = 'gratis' | 'gratis_com_cartao' | 'credito_inicial' | 'pago'
export type PrivacidadeProvedor = 'nao_treina' | 'pode_treinar' | 'exige_aceite'
export type FormatoProvedor = 'openai' | 'gemini' | 'cohere'

export interface ModeloCatalogo {
  idDoModelo: string
  nome: string
  contexto: number
  suportaFerramentas: boolean
  gratis: boolean
  precoEntradaPorMilhao: number | null
  precoSaidaPorMilhao: number | null
  notaDeCodigo: number | null
  fonteDaNota: string | null
}

export interface ProvedorCatalogo {
  slug: string
  nome: string
  urlCadastro: string
  urlChaves: string
  urlDocumentacao: string
  urlBaseApi: string
  formato: FormatoProvedor
  plano: PlanoProvedor
  limitesResumo: string
  resetDeCota: string
  privacidade: PrivacidadeProvedor
  exigeCartao: boolean
  exigeTelefone: boolean
  qualidadeParaCodigo: number
  padraoDaChave: string | null
  notas: string
  passoAPasso: string[]
  verificadoEm: string
  ativo: boolean
  modelos: ModeloCatalogo[]
}
