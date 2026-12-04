import { formatarTabelaMarkdown } from '@tui/markdown/formatarTabelaMarkdown'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDaTabelaMarkdown = {
  readonly cabecalhos: readonly string[]
  readonly linhas: readonly (readonly string[])[]
  readonly tema: TemaDoHivecode
}

export function TabelaMarkdown({ cabecalhos, linhas, tema }: PropriedadesDaTabelaMarkdown) {
  const formatada = formatarTabelaMarkdown(cabecalhos, linhas, tema.estiloDeBorda)
  const { paleta } = tema

  return (
    <box flexDirection="column" marginTop={1} marginBottom={1}>
      <text fg={paleta.borda}>{formatada.bordaSuperior}</text>
      <text fg={paleta.melBrilho}>
        <strong>{formatada.cabecalho}</strong>
      </text>
      <text fg={paleta.borda}>{formatada.bordaDivisoria}</text>
      {formatada.linhas.map((linha) => (
        <text key={linha.id} fg={paleta.textoPrincipal}>
          {linha.texto}
        </text>
      ))}
      <text fg={paleta.borda}>{formatada.bordaInferior}</text>
    </box>
  )
}
