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
import { memo, useRef } from 'react'

export type PropriedadesDaLinhaDeAtividade = {
  readonly atividade?: AtividadeAtual
  readonly ocupado: boolean
  readonly aguardandoAprovacao?: boolean
  readonly modoDeAnimacoes?: ModoDeAnimacoes
  readonly turnoIniciadoEmMs?: number
  readonly tokensEstimados?: number
  readonly passoAtual?: number
  readonly limiteDePassos?: number
  readonly tema: TemaDoHivecode
  readonly agoraEmMs?: number
}

function formatarRotuloDeAtividade(
  atividade: AtividadeAtual | undefined,
  aguardandoAprovacao: boolean,
): string | undefined {
  if (aguardandoAprovacao) {
    return 'Aguardando sua aprovação'
  }
  if (!atividade) {
    return undefined
  }
  return atividade.alvo ? `${atividade.rotulo} ${atividade.alvo}` : atividade.rotulo
}

function useInicioAjustadoPorPausa(
  inicioBruto: number | undefined,
  pausado: boolean,
  agoraExterno: number | undefined,
): { readonly inicioAjustado?: number; readonly agoraEfetivo?: number } {
  const pausaInicioRef = useRef<number | undefined>(undefined)
  const acumuladoPausaRef = useRef(0)
  const turnoRef = useRef(inicioBruto)
  if (turnoRef.current !== inicioBruto) {
    turnoRef.current = inicioBruto
    pausaInicioRef.current = undefined
    acumuladoPausaRef.current = 0
  }
  const agora = agoraExterno ?? Date.now()
  if (pausado && pausaInicioRef.current === undefined) {
    pausaInicioRef.current = agora
  }
  if (!pausado && pausaInicioRef.current !== undefined) {
    acumuladoPausaRef.current += Math.max(0, agora - pausaInicioRef.current)
    pausaInicioRef.current = undefined
  }
  if (inicioBruto === undefined) {
    return {}
  }
  const inicioAjustado = inicioBruto + acumuladoPausaRef.current
  const agoraEfetivo = pausaInicioRef.current ?? agoraExterno
  return {
    inicioAjustado,
    ...(agoraEfetivo !== undefined ? { agoraEfetivo } : {}),
  }
}

function ConteudoDaLinhaDeAtividade({
  rotulo,
  animado,
  modo,
  tema,
}: {
  readonly rotulo?: string
  readonly animado: boolean
  readonly modo: ModoDeAnimacoes
  readonly tema: TemaDoHivecode
}) {
  return (
    <>
      <Spinner ativo={animado} modo={modo} tema={tema} />{' '}
      {rotulo ? (
        <TextoComBrilho texto={rotulo} ativo={animado} modo={modo} tema={tema} />
      ) : (
        <VerboRotativo ativo={animado} modo={modo} tema={tema} />
      )}
    </>
  )
}

function IndicadoresDaAtividade(props: {
  readonly inicioAjustado?: number
  readonly agoraEfetivo?: number
  readonly tokens: number
  readonly animado: boolean
  readonly modo: ModoDeAnimacoes
  readonly passoAtual: number
  readonly limiteDePassos: number
  readonly tema: TemaDoHivecode
}) {
  return (
    <>
      {props.inicioAjustado !== undefined ? (
        <ContadorDeAtividade
          iniciadaEmMs={props.inicioAjustado}
          tokens={props.tokens}
          ativo={props.animado}
          modo={props.modo}
          tema={props.tema}
          {...(props.agoraEfetivo !== undefined ? { agoraEmMs: props.agoraEfetivo } : {})}
        />
      ) : null}
      {props.passoAtual > 0 ? (
        <BarraDePasso
          passoAtual={props.passoAtual}
          limiteDePassos={props.limiteDePassos}
          tema={props.tema}
        />
      ) : null}
    </>
  )
}

export const LinhaDeAtividade = memo(function LinhaDeAtividade({
  atividade,
  ocupado,
  aguardandoAprovacao = false,
  modoDeAnimacoes = 'completas',
  turnoIniciadoEmMs,
  tokensEstimados = 0,
  passoAtual = 0,
  limiteDePassos = 20,
  tema,
  agoraEmMs,
}: PropriedadesDaLinhaDeAtividade) {
  const { inicioAjustado, agoraEfetivo } = useInicioAjustadoPorPausa(
    turnoIniciadoEmMs ?? atividade?.iniciadaEmMs,
    aguardandoAprovacao,
    agoraEmMs,
  )
  if (!ocupado && !atividade && !aguardandoAprovacao) return null
  const { paleta } = tema
  const rotulo = formatarRotuloDeAtividade(atividade, aguardandoAprovacao)
  const animado = ocupado && !aguardandoAprovacao

  return (
    <box
      flexDirection="row"
      flexShrink={0}
      justifyContent="space-between"
      paddingLeft={1}
      paddingRight={1}
      height={1}
      backgroundColor={paleta.fundoPrincipal}
    >
      <text fg={aguardandoAprovacao ? paleta.destaqueSecundario : paleta.mel} selectable={false}>
        <ConteudoDaLinhaDeAtividade
          {...(rotulo ? { rotulo } : {})}
          animado={animado}
          modo={modoDeAnimacoes}
          tema={tema}
        />
        <IndicadoresDaAtividade
          {...(inicioAjustado !== undefined ? { inicioAjustado } : {})}
          {...(agoraEfetivo !== undefined ? { agoraEfetivo } : {})}
          tokens={tokensEstimados}
          animado={animado}
          modo={modoDeAnimacoes}
          passoAtual={passoAtual}
          limiteDePassos={limiteDePassos}
          tema={tema}
        />
      </text>
      <text fg={paleta.textoSecundario} selectable={false}>
        {aguardandoAprovacao ? 's/a/n decide · Esc nega' : 'Esc interrompe'}
      </text>
    </box>
  )
})
