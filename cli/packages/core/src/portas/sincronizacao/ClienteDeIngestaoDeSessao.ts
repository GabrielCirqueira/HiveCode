import type { RegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'

export type PedidoDeLoteDeSessao = {
  readonly urlServidor: string
  readonly credencial: string
  readonly idLocal: string
  readonly registros: readonly RegistroDeSessao[]
}

export type ResultadoDoLoteDeSessao = {
  readonly aceitos: number
  readonly ultimaSequencia: number
}

export type PedidoDeMetadadosDeSessao = {
  readonly urlServidor: string
  readonly credencial: string
  readonly idLocal: string
  readonly encerradaEm?: string
  readonly titulo?: string
  readonly origem?: 'relatorio'
}

export interface ClienteDeIngestaoDeSessao {
  enviarLote(pedido: PedidoDeLoteDeSessao): Promise<ResultadoDoLoteDeSessao>
  atualizarMetadados(pedido: PedidoDeMetadadosDeSessao): Promise<{ readonly uuid: string }>
}
