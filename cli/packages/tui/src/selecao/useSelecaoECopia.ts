import { useRenderer, useSelectionHandler } from '@opentui/react'
import {
  type AreaDeTransferencia,
  formatarFeedbackDeCopia,
} from '@tui/areaDeTransferencia/AreaDeTransferencia'
import type { AmbienteDeCopia } from '@tui/areaDeTransferencia/construirSequenciaOsc52'
import { criarAreaDeTransferencia } from '@tui/areaDeTransferencia/criarAreaDeTransferencia'
import { useCallback, useMemo, useRef } from 'react'

const DURACAO_FEEDBACK_COPIA_MS = 1_500

export type OpcoesDeSelecaoECopia = {
  readonly copiarAoSelecionar: boolean
  readonly ambiente?: AmbienteDeCopia
  readonly areaDeTransferencia?: AreaDeTransferencia
  readonly mostrarAvisoDeStatus: (texto: string, expiraEmMs: number) => void
  readonly obterAgoraEmMs?: () => number
}

export type ControleDeSelecaoECopia = {
  readonly temSelecao: () => boolean
  readonly copiarSelecao: () => void
  readonly copiarTexto: (texto: string) => void
}

export function useSelecaoECopia(opcoes: OpcoesDeSelecaoECopia): ControleDeSelecaoECopia {
  const renderer = useRenderer()
  const ultimoTextoSelecionadoRef = useRef('')
  const area = useMemo(
    () =>
      opcoes.areaDeTransferencia ??
      criarAreaDeTransferencia({
        ...(opcoes.ambiente ? { ambiente: opcoes.ambiente } : {}),
      }),
    [opcoes.ambiente, opcoes.areaDeTransferencia],
  )
  const obterAgora = opcoes.obterAgoraEmMs ?? Date.now

  const copiarTexto = useCallback(
    (texto: string) => {
      void area.copiar(texto).then((resultado) => {
        opcoes.mostrarAvisoDeStatus(
          formatarFeedbackDeCopia(resultado),
          obterAgora() + DURACAO_FEEDBACK_COPIA_MS,
        )
      })
    },
    [area, obterAgora, opcoes.mostrarAvisoDeStatus],
  )

  useSelectionHandler((selecao) => {
    const texto = selecao.getSelectedText().trimEnd()
    ultimoTextoSelecionadoRef.current = texto
    if (opcoes.copiarAoSelecionar && !selecao.isDragging && texto.length > 0) {
      copiarTexto(texto)
    }
  })

  const temSelecao = useCallback(() => {
    const atual = renderer.getSelection()?.getSelectedText() ?? ultimoTextoSelecionadoRef.current
    return atual.trim().length > 0
  }, [renderer])

  const copiarSelecao = useCallback(() => {
    const atual = renderer.getSelection()?.getSelectedText() ?? ultimoTextoSelecionadoRef.current
    if (atual.trim().length === 0) {
      return
    }
    ultimoTextoSelecionadoRef.current = ''
    renderer.clearSelection()
    copiarTexto(atual)
  }, [copiarTexto, renderer])

  return { temSelecao, copiarSelecao, copiarTexto }
}
