import type { ResumoDeAba } from '@tui/abas/EstadoDasAbas'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import { truncarPorPalavra } from '@tui/layout/truncarTextoVisual'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDaBarraDeAbas = {
  readonly abas: readonly ResumoDeAba[]
  readonly ativaId: string
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
}

function rotuloDaAba(
  aba: ResumoDeAba,
  indice: number,
  compacto: boolean,
  unicaAba: boolean,
): string {
  const numero = String(indice + 1).padStart(2, '0')
  if (unicaAba) {
    return aba.ocupado ? `${numero} ● ativa` : `${numero} ativa`
  }
  const base = truncarPorPalavra(aba.titulo, compacto ? 14 : 22)
  return aba.ocupado ? `${numero} ● ${base}` : `${numero} ${base}`
}

export function BarraDeAbas({ abas, ativaId, tema, layout }: PropriedadesDaBarraDeAbas) {
  const { paleta } = tema
  const unicaAba = abas.length === 1
  return (
    <box
      flexDirection="row"
      flexShrink={0}
      height={layout.alturaAbas}
      paddingLeft={1}
      paddingRight={1}
      backgroundColor={paleta.fundoElevado}
    >
      {abas.map((aba, indice) => {
        const ativa = aba.id === ativaId
        const texto = `[${rotuloDaAba(aba, indice, layout.modoCompacto, unicaAba)}]`
        return (
          <text
            key={aba.id}
            fg={ativa ? paleta.fundoPrincipal : paleta.textoSecundario}
            bg={ativa ? paleta.melBrilho : paleta.fundoElevado}
            selectable={false}
          >
            {` ${texto} `}
          </text>
        )
      })}
    </box>
  )
}
