export interface TokenVinculacaoGerado {
  token: string
  expiraEm: string
}

export interface DispositivoVinculado {
  uuid: string
  nome: string
  sistema: string
  versaoDoCli: string
  prefixoVisivel: string
  ultimoAcessoEm: string | null
  criadoEm: string
  desatualizado: boolean
  inativoHaMaisDeSessentaDias: boolean
}
