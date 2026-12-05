import type { ModoDeAnimacoes } from '@hivecode/core'
import {
  BarraDePasso,
  ContadorDeAtividade,
  Spinner,
  TextoComBrilho,
  VerboRotativo,
} from '@tui/animacao/ComponentesDeAnimacao'
import type { AtividadeAtual } from '@tui/estado/reduzirAtividade'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'
import { memo } from 'react'

export type PropriedadesDaLinhaDeAtividade = {
  readonly atividade?: AtividadeAtual
  readonly ocupado: boolean
  readonly modoDeAnimacoes?: ModoDeAnimacoes
  readonly turnoIniciadoEmMs?: number
  readonly tokensEstimados?: number
  readonly passoAtual?: number
  readonly limiteDePassos?: number
  readonly tema: TemaDoHivecode
  readonly agoraEmMs?: number
}

function formatarRotuloDeAtividade(atividade?: AtividadeAtual): string | undefined {
  if (!atividade) {
    return undefined
  }
  return atividade.alvo ? `${atividade.rotulo} ${atividade.alvo}` : atividade.rotulo
}

export const LinhaDeAtividade = memo(function LinhaDeAtividade({
  atividade,
  ocupado,
  modoDeAnimacoes = 'completas',
  turnoIniciadoEmMs,
  tokensEstimados = 0,
  passoAtual = 0,
  limiteDePassos = 20,
  tema,
  agoraEmMs,
}: PropriedadesDaLinhaDeAtividade) {
  if (!ocupado && !atividade) {
    return null
  }
  const { paleta } = tema
  const rotulo = formatarRotuloDeAtividade(atividade)
  const inicio = atividade?.iniciadaEmMs ?? turnoIniciadoEmMs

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
        <Spinner ativo={ocupado} modo={modoDeAnimacoes} tema={tema} />{' '}
        {rotulo ? (
          <TextoComBrilho texto={rotulo} ativo={ocupado} modo={modoDeAnimacoes} tema={tema} />
        ) : (
          <VerboRotativo ativo={ocupado} modo={modoDeAnimacoes} tema={tema} />
        )}
        {inicio !== undefined ? (
          <ContadorDeAtividade
            iniciadaEmMs={inicio}
            tokens={tokensEstimados}
            ativo={ocupado}
            modo={modoDeAnimacoes}
            tema={tema}
            {...(agoraEmMs !== undefined ? { agoraEmMs } : {})}
          />
        ) : null}
        {passoAtual > 0 ? (
          <BarraDePasso passoAtual={passoAtual} limiteDePassos={limiteDePassos} tema={tema} />
        ) : null}
      </text>
      <text fg={paleta.textoSecundario}>Esc interrompe</text>
    </box>
  )
})
