import type { PedidoDeConversa, RespostaDeConversa } from '../../dominio/conversa/Conversa'

export interface ClienteDeProvedor {
  readonly id: string
  conversar(pedido: PedidoDeConversa): Promise<RespostaDeConversa>
}
