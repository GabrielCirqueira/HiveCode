import { VERSAO_DO_HIVECODE } from '@hivecode/core'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import { truncarPorPalavra } from '@tui/layout/truncarTextoVisual'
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
  const titulo = truncarPorPalavra(tituloDaSessao, layout.modoCompacto ? 20 : 36)
  const infoProvedor =
    !layout.modoCompacto && provedorAtivo
      ? `${icones.provedor} ${provedorAtivo}${modeloAtivo ? ` ${icones.separador} ${modeloAtivo}` : ''}`
      : ''

  return (
    <box
      flexDirection="row"
      flexShrink={0}
      justifyContent="space-between"
      alignItems="center"
      height={layout.alturaCabecalho}
      paddingLeft={1}
      paddingRight={1}
      backgroundColor={paleta.fundoSuperficie}
    >
      <text fg={paleta.melBrilho} selectable={false}>
        <span fg={paleta.borda}>{`${b.cantoSE}${b.horizontal} `}</span>
        <strong>
          {icones.marca} Hivecode {VERSAO_DO_HIVECODE}
        </strong>
        <span fg={paleta.textoSecundario}>{` ${b.horizontal} ${titulo}`}</span>
      </text>
      <text fg={paleta.textoSecundario} selectable={false}>
        {infoProvedor}
        <span fg={paleta.borda}>{` ${b.horizontal}${b.cantoSD}`}</span>
      </text>
    </box>
  )
}
