export type SessaoListada = {
  uuid: string
  titulo: string
  projeto: string | null
  dispositivo: string
  inicio: string
  encerradaEm: string | null
  duracaoSegundos: number
  estado: 'ativa' | 'encerrada' | 'relatada'
  provedores: string[]
  mensagens: number
  ferramentas: number
  erros: number
  tokens: number
  temErro: boolean
  aoVivo: boolean
}

export type PaginaDeSessoes = {
  itens: SessaoListada[]
  proximoCursor: string | null
}

export type FiltroDeSessoes = {
  projeto: string
  provedor: string
  estado: string
  desde: string
  ate: string
  texto: string
}
