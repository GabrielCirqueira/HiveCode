import type { PedidoDeConversa, RespostaDeConversa } from '@/dominio/conversa/Conversa'
import type { ClienteDeProvedor } from '@/portas/provedores/ClienteDeProvedor'

type AcaoProgramada =
  | { readonly tipo: 'resposta'; readonly valor: RespostaDeConversa }
  | {
      readonly tipo: 'erro'
      readonly erro: Error
      readonly trechosAntesDaFalha?: readonly string[]
    }

export class ClienteDeProvedorFalso implements ClienteDeProvedor {
  readonly id: string
  readonly pedidosRecebidos: PedidoDeConversa[] = []
  private readonly fila: AcaoProgramada[] = []

  constructor(id = 'provedor-falso') {
    this.id = id
  }

  responderCom(resposta: RespostaDeConversa): this {
    this.fila.push({ tipo: 'resposta', valor: resposta })
    return this
  }

  falharCom(erro: Error, trechosAntesDaFalha?: readonly string[]): this {
    this.fila.push(
      trechosAntesDaFalha !== undefined
        ? { tipo: 'erro', erro, trechosAntesDaFalha }
        : { tipo: 'erro', erro },
    )
    return this
  }

  async conversar(pedido: PedidoDeConversa): Promise<RespostaDeConversa> {
    this.pedidosRecebidos.push(pedido)
    const proximo = this.fila.shift()
    if (!proximo) {
      return { texto: '', chamadas: [] }
    }
    if (proximo.tipo === 'erro') {
      for (const trecho of proximo.trechosAntesDaFalha ?? []) {
        pedido.aoReceberTrecho?.(trecho)
      }
      throw proximo.erro
    }
    return proximo.valor
  }
}
