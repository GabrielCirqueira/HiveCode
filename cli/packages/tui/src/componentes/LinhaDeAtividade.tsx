import type { AtividadeAtual } from '@tui/estado/reduzirAtividade'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDaLinhaDeAtividade = {
  readonly atividade?: AtividadeAtual
  readonly ocupado: boolean
  readonly tema: TemaDoHivecode
  readonly agoraEmMs?: number
}

export function LinhaDeAtividade({
  atividade,
  ocupado,
  tema,
  agoraEmMs,
}: PropriedadesDaLinhaDeAtividade) {
  if (!ocupado && !atividade) {
    return null
  }
  const { paleta, icones } = tema
  const segundos = atividade
    ? Math.max(0, Math.floor(((agoraEmMs ?? Date.now()) - atividade.iniciadaEmMs) / 1_000))
    : 0
  const rotulo = atividade
    ? atividade.alvo
      ? `${atividade.rotulo} ${atividade.alvo}`
      : atividade.rotulo
    : 'Pensando...'
  const tempo = segundos > 0 ? ` ${icones.separador} ${segundos}s` : ''

  return (
    <box
      flexDirection="row"
      justifyContent="space-between"
      paddingLeft={1}
      paddingRight={1}
      height={1}
      backgroundColor={paleta.fundoPrincipal}
    >
      <text fg={paleta.mel}>
        {icones.carregando} {rotulo}
        {tempo}
      </text>
      <text fg={paleta.textoSecundario}>Esc interrompe</text>
    </box>
  )
}
