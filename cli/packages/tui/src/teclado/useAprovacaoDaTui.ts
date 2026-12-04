import type { DecisaoDeAprovacao, PedidoDeAprovacao } from '@hivecode/core'
import { useCallback, useEffect, useState } from 'react'

export type PonteDeAprovacaoDaTui = {
  readonly conectar: (ouvintes: {
    readonly aoPedir: (pedido: PedidoDeAprovacao) => void
    readonly aoResolver?: () => void
  }) => void
  readonly decidir: (decisao: DecisaoDeAprovacao) => void
}

export type ControleDeAprovacaoDaTui = {
  readonly pedido: PedidoDeAprovacao | undefined
  readonly decidir: (decisao: DecisaoDeAprovacao) => void
}

export function useAprovacaoDaTui(
  ponte: PonteDeAprovacaoDaTui | undefined,
): ControleDeAprovacaoDaTui {
  const [pedido, definirPedido] = useState<PedidoDeAprovacao | undefined>(undefined)

  useEffect(() => {
    if (!ponte) {
      return
    }
    ponte.conectar({
      aoPedir: (proximo) => definirPedido(proximo),
      aoResolver: () => definirPedido(undefined),
    })
  }, [ponte])

  const decidir = useCallback(
    (decisao: DecisaoDeAprovacao) => {
      ponte?.decidir(decisao)
    },
    [ponte],
  )

  return { pedido, decidir }
}
