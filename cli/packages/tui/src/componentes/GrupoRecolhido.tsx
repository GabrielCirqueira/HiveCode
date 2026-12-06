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
  const linhasSaida = (item.saidaResumida ?? '')
    .split('\n')
    .filter((l) => l.trim().length > 0)
    .map((texto, ordem) => ({ id: `${item.ferramenta}-s-${ordem + 1}`, texto }))
  return (
    <box flexDirection="column">
      <text fg={item.sucesso ? paleta.textoSecundario : paleta.erro}>
        {'  '}
        {marca} {item.ferramenta}
        {alvo} ({item.duracaoMs}ms){motivo}
      </text>
      {linhasSaida.map((linha) => (
        <text key={linha.id} fg={paleta.textoSuave}>
          {`    ${tema.destaqueLateral} ${linha.texto}`}
        </text>
      ))}
    </box>
  )
}

export function GrupoRecolhido({ grupo, tema }: PropriedadesDoGrupoRecolhido) {
  const { paleta } = tema
  const cabecalho = formatarResumoDoGrupo(grupo)
  const notasComChave = (grupo.notas ?? []).map((texto, ordem) => ({
    id: `${grupo.id}-nota-${ordem + 1}-${texto.slice(0, 12)}`,
    texto,
  }))

  return (
    <box flexDirection="column" paddingLeft={1} paddingRight={1} marginBottom={1}>
      <text fg={paleta.textoSecundario} selectable={false}>
        {cabecalho} <span fg={paleta.borda}>(Ctrl+O detalhes)</span>
      </text>
      {grupo.expandido
        ? [
            ...grupo.itens.map((item) => (
              <LinhaDeItemDoGrupo
                key={`${grupo.id}-${item.ferramenta}-${item.alvo ?? ''}-${item.duracaoMs}`}
                item={item}
                tema={tema}
              />
            )),
            ...notasComChave.map((nota) => (
              <text key={nota.id} fg={paleta.textoSuave}>
                {`  ${tema.icones.separador} ${nota.texto}`}
              </text>
            )),
          ]
        : null}
    </box>
  )
}
