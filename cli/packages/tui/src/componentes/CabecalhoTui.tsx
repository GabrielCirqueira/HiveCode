import { VERSAO_DO_HIVECODE } from '@hivecode/core'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDoCabecalhoTui = {
  readonly tituloDaSessao: string
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
}

export function CabecalhoTui({ tituloDaSessao, tema, layout }: PropriedadesDoCabecalhoTui) {
  const { paleta, icones } = tema
  return (
    <box
      flexDirection="row"
      justifyContent="space-between"
      alignItems="center"
      height={layout.alturaCabecalho}
      paddingLeft={1}
      paddingRight={1}
      backgroundColor={paleta.fundoSuperficie}
    >
      <text fg={paleta.melBrilho}>
        <strong>
          {icones.marca} Hivecode {VERSAO_DO_HIVECODE}
        </strong>
      </text>
      <text fg={paleta.textoSecundario}>
        {layout.modoCompacto ? tituloDaSessao.slice(0, 24) : tituloDaSessao}
      </text>
    </box>
  )
}
