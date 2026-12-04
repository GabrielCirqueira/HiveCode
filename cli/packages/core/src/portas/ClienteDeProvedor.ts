import type { PedidoDeConversa, RespostaDeConversa } from '../dominio/Conversa'

export interface ClienteDeProvedor {
  readonly id: string
  conversar(pedido: PedidoDeConversa): Promise<RespostaDeConversa>
}

