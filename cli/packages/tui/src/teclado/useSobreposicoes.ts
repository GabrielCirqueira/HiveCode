import {
  type AcaoDaPaleta,
  criarEstadoDaPaleta,
  type EstadoDaPaleta,
  reduzirPaleta,
} from '@tui/paleta/estadoDaPaleta'
import type { SobreposicaoDaTui } from '@tui/teclado/tratarTeclaDaTui'
import { type Dispatch, useCallback, useReducer, useState } from 'react'

export type ControleDeSobreposicoes = {
  readonly sobreposicao: SobreposicaoDaTui
  readonly paleta: EstadoDaPaleta
  readonly despacharPaleta: Dispatch<AcaoDaPaleta>
  readonly abrirPaleta: () => void
  readonly abrirAjuda: () => void
  readonly fechar: () => void
}

export function useSobreposicoes(): ControleDeSobreposicoes {
  const [sobreposicao, definirSobreposicao] = useState<SobreposicaoDaTui>('nenhuma')
  const [paleta, despacharPaleta] = useReducer(reduzirPaleta, undefined, criarEstadoDaPaleta)

  const abrirPaleta = useCallback(() => {
    despacharPaleta({ tipo: 'Reiniciar' })
    definirSobreposicao('paleta')
  }, [])
  const abrirAjuda = useCallback(() => definirSobreposicao('ajuda'), [])
  const fechar = useCallback(() => definirSobreposicao('nenhuma'), [])

  return { sobreposicao, paleta, despacharPaleta, abrirPaleta, abrirAjuda, fechar }
}
