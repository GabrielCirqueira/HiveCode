import type { SugestaoDeEntrada } from '@tui/entrada/EstadoDaEntrada'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDaListaDeSugestoes = {
  readonly sugestoes: readonly SugestaoDeEntrada[]
  readonly indiceSelecionado: number
  readonly tema: TemaDoHivecode
}

export function ListaDeSugestoes({
  sugestoes,
  indiceSelecionado,
  tema,
}: PropriedadesDaListaDeSugestoes) {
  const { paleta, icones } = tema
  const itens = sugestoes.map((sugestao, indice) => ({
    sugestao,
    selecionada: indice === indiceSelecionado,
  }))

  return (
    <box
      flexDirection="column"
      backgroundColor={paleta.fundoElevado}
      paddingLeft={1}
      paddingRight={1}
    >
      {itens.map(({ sugestao, selecionada }) => (
        <text
          key={sugestao.id}
          fg={selecionada ? paleta.melBrilho : paleta.textoSecundario}
          bg={selecionada ? paleta.melSuave : paleta.fundoElevado}
        >
          {selecionada ? `${icones.prompt} ` : '  '}
          <strong>{sugestao.rotulo}</strong>
          {sugestao.descricao.length > 0 ? ` ${icones.separador} ${sugestao.descricao}` : ''}
        </text>
      ))}
    </box>
  )
}
