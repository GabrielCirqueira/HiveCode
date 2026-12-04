import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'
import { useState } from 'react'

export type PropriedadesDaEntradaFixa = {
  readonly ocupado: boolean
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
  readonly aoEnviar: (texto: string) => void
}

export function EntradaFixa({ ocupado, tema, layout, aoEnviar }: PropriedadesDaEntradaFixa) {
  const [valor, setValor] = useState('')
  const { paleta, icones } = tema

  const tratarEnvio = (origem: string | object) => {
    const textoSubmetido = typeof origem === 'string' ? origem : valor
    const limpo = textoSubmetido.trim()
    if (ocupado || limpo.length === 0) {
      return
    }
    setValor('')
    aoEnviar(limpo)
  }

  return (
    <box
      flexDirection="row"
      alignItems="center"
      height={layout.alturaEntrada}
      border
      borderStyle={tema.estiloDeBorda}
      borderColor={ocupado ? paleta.borda : paleta.bordaFoco}
      backgroundColor={paleta.fundoEntrada}
      paddingLeft={1}
      paddingRight={1}
    >
      <text fg={ocupado ? paleta.textoSuave : paleta.melBrilho}>
        <strong>{ocupado ? icones.carregando : icones.prompt} </strong>
      </text>
      <input
        value={valor}
        focused={!ocupado}
        flexGrow={1}
        placeholder={
          ocupado ? 'Aguardando resposta do agente...' : 'Digite um pedido ou /comando...'
        }
        textColor={paleta.textoPrincipal}
        placeholderColor={paleta.textoSuave}
        backgroundColor={paleta.fundoEntrada}
        focusedBackgroundColor={paleta.fundoEntrada}
        focusedTextColor={paleta.textoPrincipal}
        onInput={setValor}
        onSubmit={tratarEnvio}
      />
    </box>
  )
}
