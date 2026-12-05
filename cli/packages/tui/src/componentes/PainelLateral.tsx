import type { ResumoDeEstadoDoProvedor, ResumoDeUsoPorProvedor } from '@hivecode/core'
import type { AlteracaoVisualDeArquivo } from '@tui/diff/gerarDiffDeArquivo'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import {
  type LinhaDoPainel,
  montarLinhasDeArquivos,
  montarLinhasDeProvedores,
  montarLinhasDeUso,
} from '@tui/painel/formatarPainelLateral'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDoPainelLateral = {
  readonly provedores: readonly ResumoDeEstadoDoProvedor[]
  readonly usos: readonly ResumoDeUsoPorProvedor[]
  readonly arquivos: readonly AlteracaoVisualDeArquivo[]
  readonly provedorAtivo: string
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
}

function Secao({
  titulo,
  linhas,
  tema,
}: {
  readonly titulo: string
  readonly linhas: readonly LinhaDoPainel[]
  readonly tema: TemaDoHivecode
}) {
  const { paleta } = tema
  return (
    <box flexDirection="column" marginBottom={1}>
      <text fg={paleta.melBrilho}>
        <strong>{titulo.toUpperCase()}</strong>
      </text>
      <text fg={paleta.borda}>{tema.separador.repeat(18)}</text>
      {linhas.map((linha) => (
        <text key={linha.id} fg={linha.destaque ? paleta.mel : paleta.textoSecundario}>
          {linha.texto}
        </text>
      ))}
    </box>
  )
}

export function PainelLateral({
  provedores,
  usos,
  arquivos,
  provedorAtivo,
  tema,
  layout,
}: PropriedadesDoPainelLateral) {
  const { paleta, icones } = tema
  return (
    <box
      flexDirection="column"
      width={layout.larguraPainel}
      height={layout.alturaConversa}
      border
      borderStyle={tema.estiloDeBorda}
      borderColor={paleta.borda}
      backgroundColor={paleta.fundoElevado}
      paddingLeft={1}
      paddingRight={1}
    >
      <text fg={paleta.melBrilho}>
        <strong>
          {icones.marca} Painel {icones.separador} Ctrl+B
        </strong>
      </text>
      <Secao
        titulo="Provedores"
        linhas={montarLinhasDeProvedores(provedores, provedorAtivo)}
        tema={tema}
      />
      <Secao titulo="Uso" linhas={montarLinhasDeUso(usos)} tema={tema} />
      <Secao titulo="Arquivos" linhas={montarLinhasDeArquivos(arquivos)} tema={tema} />
    </box>
  )
}
