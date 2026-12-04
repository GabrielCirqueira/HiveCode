import type { ResumoDeEstadoDoProvedor, ResumoDeUsoPorProvedor } from '@hivecode/core'
import { useCallback, useEffect, useState } from 'react'

export type FonteDoPainelLateral = {
  readonly obterEstadosDosProvedores: () => Promise<readonly ResumoDeEstadoDoProvedor[]>
  readonly obterResumoDeUso: () => readonly ResumoDeUsoPorProvedor[]
}

export type ControleDoPainelLateral = {
  readonly aberto: boolean
  readonly provedores: readonly ResumoDeEstadoDoProvedor[]
  readonly usos: readonly ResumoDeUsoPorProvedor[]
  readonly alternar: () => void
}

const SEM_PROVEDORES: readonly ResumoDeEstadoDoProvedor[] = []
const SEM_USOS: readonly ResumoDeUsoPorProvedor[] = []

export function usePainelLateral(fonte: FonteDoPainelLateral | undefined): ControleDoPainelLateral {
  const [aberto, definirAberto] = useState(false)
  const [provedores, definirProvedores] = useState(SEM_PROVEDORES)
  const [usos, definirUsos] = useState(SEM_USOS)
  const alternar = useCallback(() => definirAberto((atual) => !atual), [])

  useEffect(() => {
    if (!aberto || !fonte) {
      return
    }
    definirUsos(fonte.obterResumoDeUso())
    let cancelado = false
    void fonte.obterEstadosDosProvedores().then((lista) => {
      if (!cancelado) {
        definirProvedores(lista)
      }
    })
    return () => {
      cancelado = true
    }
  }, [aberto, fonte])

  return { aberto, provedores, usos, alternar }
}
