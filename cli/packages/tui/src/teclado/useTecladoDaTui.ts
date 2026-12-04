import { decodePasteBytes } from '@opentui/core'
import { useKeyboard, usePaste } from '@opentui/react'
import { type ContextoDoTeclado, tratarTeclaDaTui } from '@tui/teclado/tratarTeclaDaTui'

export function useTecladoDaTui(contexto: ContextoDoTeclado): void {
  useKeyboard((tecla) => tratarTeclaDaTui(tecla, contexto))
  usePaste((evento) => {
    if (contexto.sobreposicao !== 'nenhuma' || contexto.ocupado) {
      return
    }
    contexto.aoEntrada({ tipo: 'Colar', conteudo: decodePasteBytes(evento.bytes) })
  })
}
