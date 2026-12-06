export interface Usuario {
  uuid: string
  nome: string
  email: string
  criadoEm: string
  id?: number
  nomeCompleto?: string
  username?: string
  roles?: string[]
}

export interface Paginacao {
  pagina: number
  porPagina: number
  total: number
  totalPaginas: number
}

export interface FiltrosBase {
  pagina?: number
  porPagina?: number
  busca?: string
}
