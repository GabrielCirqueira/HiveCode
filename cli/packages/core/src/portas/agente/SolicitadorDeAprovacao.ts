import type { DecisaoDeAprovacao, PedidoDeAprovacao } from '../../dominio/seguranca/Permissao'

export interface SolicitadorDeAprovacao {
  solicitar(pedido: PedidoDeAprovacao): Promise<DecisaoDeAprovacao>
}
