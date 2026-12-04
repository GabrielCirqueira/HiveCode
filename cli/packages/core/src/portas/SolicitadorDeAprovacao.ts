import type { DecisaoDeAprovacao, PedidoDeAprovacao } from '../dominio/Permissao'

export interface SolicitadorDeAprovacao {
  solicitar(pedido: PedidoDeAprovacao): Promise<DecisaoDeAprovacao>
}

