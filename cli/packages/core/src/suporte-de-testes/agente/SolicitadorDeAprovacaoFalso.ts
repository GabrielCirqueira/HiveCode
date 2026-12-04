import type { DecisaoDeAprovacao, PedidoDeAprovacao } from '../../dominio/seguranca/Permissao'
import type { SolicitadorDeAprovacao } from '../../portas/agente/SolicitadorDeAprovacao'

export class SolicitadorDeAprovacaoFalso implements SolicitadorDeAprovacao {
  readonly pedidosRecebidos: PedidoDeAprovacao[] = []
  private readonly decisoes: DecisaoDeAprovacao[] = []
  private readonly decisaoPadrao: DecisaoDeAprovacao

  constructor(decisaoPadrao: DecisaoDeAprovacao = 'permitir_uma_vez') {
    this.decisaoPadrao = decisaoPadrao
  }

  decidirCom(decisao: DecisaoDeAprovacao): this {
    this.decisoes.push(decisao)
    return this
  }

  async solicitar(pedido: PedidoDeAprovacao): Promise<DecisaoDeAprovacao> {
    this.pedidosRecebidos.push(pedido)
    return this.decisoes.shift() ?? this.decisaoPadrao
  }
}
