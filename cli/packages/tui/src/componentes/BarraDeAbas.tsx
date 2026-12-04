import type { ResumoDeAba } from '@tui/abas/EstadoDasAbas'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDaBarraDeAbas = {
  readonly abas: readonly ResumoDeAba[]
  readonly ativaId: string
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
}

function rotuloDaAba(aba: ResumoDeAba, compacto: boolean): string {
  const base = compacto ? aba.titulo.slice(0, 12) : aba.titulo.slice(0, 22)
  return aba.ocupado ? `… ${base}` : base
}

export function BarraDeAbas({ abas, ativaId, tema, layout }: PropriedadesDaBarraDeAbas) {
  const { paleta, icones } = tema
  return (
    <box
      flexDirection="row"
      height={layout.alturaAbas}
      paddingLeft={1}
      paddingRight={1}
      backgroundColor={paleta.fundoElevado}
    >
      {abas.map((aba) => {
        const ativa = aba.id === ativaId
        return (
          <text
            key={aba.id}
            fg={ativa ? paleta.melBrilho : paleta.textoSecundario}
            bg={ativa ? paleta.melSuave : paleta.fundoElevado}
          >
            {` ${icones.prompt}${rotuloDaAba(aba, layout.modoCompacto)} `}
          </text>
        )
      })}
    </box>
  )
}
