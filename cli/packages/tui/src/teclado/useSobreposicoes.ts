import {
  type AcaoDaPaleta,
  criarEstadoDaPaleta,
  type EstadoDaPaleta,
  reduzirPaleta,
} from '@tui/paleta/estadoDaPaleta'
import {
  type AcaoDoSeletorDeSessoes,
  criarEstadoDoSeletorDeSessoes,
  type EstadoDoSeletorDeSessoes,
  reduzirSeletorDeSessoes,
} from '@tui/sessoes/filtrarSessoes'
import type { SobreposicaoDaTui } from '@tui/teclado/tratarTeclaDaTui'
import { type Dispatch, useCallback, useReducer, useState } from 'react'

export type ControleDeSobreposicoes = {
  readonly sobreposicao: SobreposicaoDaTui
  readonly paleta: EstadoDaPaleta
  readonly seletorDeSessoes: EstadoDoSeletorDeSessoes
  readonly despacharPaleta: Dispatch<AcaoDaPaleta>
  readonly despacharSeletorDeSessoes: Dispatch<AcaoDoSeletorDeSessoes>
  readonly abrirPaleta: () => void
  readonly abrirSessoes: () => void
  readonly abrirAjuda: () => void
  readonly fechar: () => void
}

export function useSobreposicoes(): ControleDeSobreposicoes {
  const [sobreposicao, definirSobreposicao] = useState<SobreposicaoDaTui>('nenhuma')
  const [paleta, despacharPaleta] = useReducer(reduzirPaleta, undefined, criarEstadoDaPaleta)
  const [seletorDeSessoes, despacharSeletorDeSessoes] = useReducer(
    reduzirSeletorDeSessoes,
    undefined,
    criarEstadoDoSeletorDeSessoes,
  )

  const abrirPaleta = useCallback(() => {
    despacharPaleta({ tipo: 'Reiniciar' })
    definirSobreposicao('paleta')
  }, [])
  const abrirSessoes = useCallback(() => {
    despacharSeletorDeSessoes({ tipo: 'Resetar' })
    definirSobreposicao('sessoes')
  }, [])
  const abrirAjuda = useCallback(() => definirSobreposicao('ajuda'), [])
  const fechar = useCallback(() => definirSobreposicao('nenhuma'), [])

  return {
    sobreposicao,
    paleta,
    seletorDeSessoes,
    despacharPaleta,
    despacharSeletorDeSessoes,
    abrirPaleta,
    abrirSessoes,
    abrirAjuda,
    fechar,
  }
}
