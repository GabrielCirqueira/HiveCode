import type { DecisaoDeAprovacao, PedidoDeAprovacao, SolicitadorDeAprovacao } from '@hivecode/core'

type OuvintesDaPonteDeAprovacao = {
  readonly aoPedir: (pedido: PedidoDeAprovacao) => void
  readonly aoResolver?: () => void
}

export type PonteDeAprovacao = SolicitadorDeAprovacao & {
  readonly conectar: (ouvintes: OuvintesDaPonteDeAprovacao) => void
  readonly decidir: (decisao: DecisaoDeAprovacao) => void
}

export function criarPonteDeAprovacao(): PonteDeAprovacao {
  let ouvintes: OuvintesDaPonteDeAprovacao | undefined
  let resolverAtual: ((decisao: DecisaoDeAprovacao) => void) | undefined

  return {
    conectar(proximos) {
      ouvintes = proximos
    },
    decidir(decisao) {
      const resolver = resolverAtual
      resolverAtual = undefined
      ouvintes?.aoResolver?.()
      resolver?.(decisao)
    },
    async solicitar(pedido: PedidoDeAprovacao): Promise<DecisaoDeAprovacao> {
      return await new Promise<DecisaoDeAprovacao>((resolver) => {
        resolverAtual = resolver
        if (!ouvintes) {
          resolver('negar')
          return
        }
        ouvintes.aoPedir(pedido)
      })
    },
  }
}
