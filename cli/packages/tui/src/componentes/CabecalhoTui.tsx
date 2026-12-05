import { VERSAO_DO_HIVECODE } from '@hivecode/core'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDoCabecalhoTui = {
  readonly tituloDaSessao: string
  readonly provedorAtivo?: string
  readonly modeloAtivo?: string
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
}

export function CabecalhoTui({
  tituloDaSessao,
  provedorAtivo,
  modeloAtivo,
  tema,
  layout,
}: PropriedadesDoCabecalhoTui) {
  const { paleta, icones, caracteresDeBorda } = tema
  const b = caracteresDeBorda
  const titulo = layout.modoCompacto ? tituloDaSessao.slice(0, 20) : tituloDaSessao.slice(0, 32)
  const infoProvedor =
    !layout.modoCompacto && provedorAtivo
      ? `${icones.provedor} ${provedorAtivo}${modeloAtivo ? ` ${icones.separador} ${modeloAtivo}` : ''}`
      : ''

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
        <span fg={paleta.borda}>{`${b.cantoSE}${b.horizontal} `}</span>
        <strong>
          {icones.marca} Hivecode {VERSAO_DO_HIVECODE}
        </strong>
        <span fg={paleta.textoSecundario}>{` ${b.horizontal} ${titulo}`}</span>
      </text>
      <text fg={paleta.textoSecundario}>
        {infoProvedor}
        <span fg={paleta.borda}>{` ${b.horizontal}${b.cantoSD}`}</span>
      </text>
    </box>
  )
}
