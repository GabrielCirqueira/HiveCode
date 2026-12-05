import {
  formatarResumoDoGrupo,
  type GrupoDePasso,
  type ItemDeGrupoDePasso,
} from '@tui/estado/reduzirAtividade'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDoGrupoRecolhido = {
  readonly grupo: GrupoDePasso
  readonly tema: TemaDoHivecode
}

function LinhaDeItemDoGrupo({
  item,
  tema,
}: {
  readonly item: ItemDeGrupoDePasso
  readonly tema: TemaDoHivecode
}) {
  const { paleta, icones } = tema
  const marca = item.sucesso ? icones.sucesso : icones.erro
  const alvo = item.alvo ? ` ${item.alvo}` : ''
  const motivo = !item.sucesso && item.motivo ? ` — ${item.motivo}` : ''
  return (
    <text fg={item.sucesso ? paleta.textoSecundario : paleta.erro}>
      {'  '}
      {marca} {item.ferramenta}
      {alvo} ({item.duracaoMs}ms){motivo}
    </text>
  )
}

export function GrupoRecolhido({ grupo, tema }: PropriedadesDoGrupoRecolhido) {
  const { paleta } = tema
  const cabecalho = formatarResumoDoGrupo(grupo)

  return (
    <box flexDirection="column" paddingLeft={1} paddingRight={1} marginBottom={1}>
      <text fg={paleta.textoSecundario}>
        {cabecalho} <span fg={paleta.borda}>(Ctrl+O detalhes)</span>
      </text>
      {grupo.expandido
        ? grupo.itens.map((item) => (
            <LinhaDeItemDoGrupo
              key={`${grupo.id}-${item.ferramenta}-${item.alvo ?? ''}-${item.duracaoMs}`}
              item={item}
              tema={tema}
            />
          ))
        : null}
    </box>
  )
}
