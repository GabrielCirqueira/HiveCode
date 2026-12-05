import type { ResumoDeAba } from '@tui/abas/EstadoDasAbas'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDaBarraDeAbas = {
  readonly abas: readonly ResumoDeAba[]
  readonly ativaId: string
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
}

function rotuloDaAba(aba: ResumoDeAba, indice: number, compacto: boolean): string {
  const numero = String(indice + 1).padStart(2, '0')
  const base = compacto ? aba.titulo.slice(0, 12) : aba.titulo.slice(0, 20)
  return aba.ocupado ? `${numero} … ${base}` : `${numero} ${base}`
}

export function BarraDeAbas({ abas, ativaId, tema, layout }: PropriedadesDaBarraDeAbas) {
  const { paleta } = tema
  return (
    <box
      flexDirection="row"
      height={layout.alturaAbas}
      paddingLeft={1}
      paddingRight={1}
      backgroundColor={paleta.fundoElevado}
    >
      {abas.map((aba, indice) => {
        const ativa = aba.id === ativaId
        const texto = `[${rotuloDaAba(aba, indice, layout.modoCompacto)}]`
        return (
          <text
            key={aba.id}
            fg={ativa ? paleta.fundoPrincipal : paleta.textoSecundario}
            bg={ativa ? paleta.melBrilho : paleta.fundoElevado}
          >
            {` ${texto} `}
          </text>
        )
      })}
    </box>
  )
}
