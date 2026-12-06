import type { DecisaoDeAprovacao, PedidoDeAprovacao, SolicitadorDeAprovacao } from '@hivecode/core'

type OuvintesDaPonteDeAprovacao = {
  readonly aoPedir: (pedido: PedidoDeAprovacao) => void
  readonly aoResolver?: () => void
}

type ItemDaFilaDeAprovacao = {
  readonly pedido: PedidoDeAprovacao
  readonly resolver: (decisao: DecisaoDeAprovacao) => void
}

export type PonteDeAprovacao = SolicitadorDeAprovacao & {
  readonly conectar: (ouvintes: OuvintesDaPonteDeAprovacao) => void
  readonly decidir: (decisao: DecisaoDeAprovacao) => void
}

export function criarPonteDeAprovacao(): PonteDeAprovacao {
  let ouvintes: OuvintesDaPonteDeAprovacao | undefined
  const fila: ItemDaFilaDeAprovacao[] = []

  const apresentarProximo = () => {
    const proximo = fila[0]
    if (proximo && ouvintes) {
      ouvintes.aoPedir(proximo.pedido)
    }
  }

  return {
    conectar(proximos) {
      ouvintes = proximos
      apresentarProximo()
    },
    decidir(decisao) {
      const atual = fila.shift()
      ouvintes?.aoResolver?.()
      atual?.resolver(decisao)
      apresentarProximo()
    },
    async solicitar(pedido: PedidoDeAprovacao): Promise<DecisaoDeAprovacao> {
      if (!ouvintes) {
        return 'negar'
      }
      return await new Promise<DecisaoDeAprovacao>((resolver) => {
        fila.push({ pedido, resolver })
        if (fila.length === 1) {
          apresentarProximo()
        }
      })
    },
  }
}
