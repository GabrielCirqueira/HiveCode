import type { BarramentoDeEventos } from '@hivecode/core'
import type { ScrollBoxRenderable } from '@opentui/core'
import { useTerminalDimensions } from '@opentui/react'
import { DESCRICAO_DAS_ACOES, type MapaDeAtalhos } from '@tui/atalhos/MapaDeAtalhos'
import {
  type LinhaDeAjudaDeAtalho,
  listarAtalhosParaAjuda,
  mesclarMapaDeAtalhos,
} from '@tui/atalhos/mesclarMapaDeAtalhos'
import { contarLinhasDoTexto } from '@tui/entrada/EstadoDaEntrada'
import type { ComandoSugerivel } from '@tui/entrada/sugestoesDaEntrada'
import {
  type ControleDaEntrada,
  type SugestorDeArquivos,
  useEntradaAvancada,
} from '@tui/entrada/useEntradaAvancada'
import {
  type ControleDaConversa,
  type EnviadorDeEntrada,
  useEstadoDaConversa,
} from '@tui/estado/useEstadoDaConversa'
import {
  calcularLayoutDoTerminal,
  type LayoutDoTerminal,
} from '@tui/layout/calcularLayoutDoTerminal'
import {
  filtrarItensDaPaleta,
  type ItemDaPaleta,
  montarItensDaPaleta,
} from '@tui/paleta/itensDaPaleta'
import { useAtalhosDaTui } from '@tui/teclado/useAtalhosDaTui'
import { type ControleDeSobreposicoes, useSobreposicoes } from '@tui/teclado/useSobreposicoes'
import { obterTema } from '@tui/temas/obterTema'
import type { CapacidadesDoTerminal, NomeDoTema, TemaDoHivecode } from '@tui/temas/TemaDoHivecode'
import { type RefObject, useEffect, useMemo } from 'react'

export type PropriedadesDaAplicacaoTui = {
  readonly barramento: BarramentoDeEventos
  readonly capacidades: CapacidadesDoTerminal
  readonly provedorInicial: string
  readonly modeloInicial: string
  readonly tituloInicialDaSessao: string
  readonly temaInicial?: NomeDoTema
  readonly comandos?: readonly ComandoSugerivel[]
  readonly sugerirArquivos?: SugestorDeArquivos
  readonly atalhosPersonalizados?: unknown
  readonly aoEnviarEntrada: EnviadorDeEntrada
  readonly aoEncerrar: () => void
}

export type ControleDaTui = {
  readonly conversa: ControleDaConversa
  readonly entrada: ControleDaEntrada
  readonly sobreposicoes: ControleDeSobreposicoes
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
  readonly itensDaPaleta: readonly ItemDaPaleta[]
  readonly ajudaDeAtalhos: readonly LinhaDeAjudaDeAtalho[]
}

const SEM_COMANDOS: readonly ComandoSugerivel[] = []

function useMapaDeAtalhos(
  atalhosPersonalizados: unknown,
  registrarAviso: (texto: string) => void,
): MapaDeAtalhos {
  const resultado = useMemo(
    () => mesclarMapaDeAtalhos(atalhosPersonalizados),
    [atalhosPersonalizados],
  )
  useEffect(() => {
    for (const aviso of resultado.avisos) {
      registrarAviso(aviso)
    }
  }, [resultado, registrarAviso])
  return resultado.mapa
}

type EstadosDaTui = {
  readonly conversa: ControleDaConversa
  readonly entrada: ControleDaEntrada
  readonly sobreposicoes: ControleDeSobreposicoes
  readonly mapa: MapaDeAtalhos
}

function useEstadosDaTui(
  props: PropriedadesDaAplicacaoTui,
  comandos: readonly ComandoSugerivel[],
): EstadosDaTui {
  const conversa = useEstadoDaConversa({
    barramento: props.barramento,
    provedorInicial: props.provedorInicial,
    modeloInicial: props.modeloInicial,
    tituloInicialDaSessao: props.tituloInicialDaSessao,
    nomeDoTemaInicial: props.temaInicial ?? props.capacidades.temaSugerido,
    aoEnviarEntrada: props.aoEnviarEntrada,
    aoEncerrar: props.aoEncerrar,
  })
  const entrada = useEntradaAvancada({
    comandos,
    ...(props.sugerirArquivos ? { sugerirArquivos: props.sugerirArquivos } : {}),
  })
  const sobreposicoes = useSobreposicoes()
  const mapa = useMapaDeAtalhos(props.atalhosPersonalizados, conversa.registrarMensagemDeSistema)
  return { conversa, entrada, sobreposicoes, mapa }
}

function useItensDaPaleta(
  comandos: readonly ComandoSugerivel[],
  mapa: MapaDeAtalhos,
  consulta: string,
): readonly ItemDaPaleta[] {
  return useMemo(
    () => filtrarItensDaPaleta(montarItensDaPaleta(comandos, mapa, DESCRICAO_DAS_ACOES), consulta),
    [comandos, mapa, consulta],
  )
}

export function useControleDaTui(
  props: PropriedadesDaAplicacaoTui,
  referenciaRolagem: RefObject<ScrollBoxRenderable | null>,
): ControleDaTui {
  const comandos = props.comandos ?? SEM_COMANDOS
  const dimensoes = useTerminalDimensions()
  const estados = useEstadosDaTui(props, comandos)
  const { conversa, entrada, sobreposicoes, mapa } = estados
  const itensDaPaleta = useItensDaPaleta(comandos, mapa, sobreposicoes.paleta.consulta)

  useAtalhosDaTui({ ...estados, itensDaPaleta, referenciaRolagem, aoEncerrar: props.aoEncerrar })

  return {
    conversa,
    entrada,
    sobreposicoes,
    itensDaPaleta,
    tema: obterTema(conversa.estado.nomeDoTema, props.capacidades),
    ajudaDeAtalhos: listarAtalhosParaAjuda(mapa),
    layout: calcularLayoutDoTerminal({
      largura: dimensoes.width || props.capacidades.largura,
      altura: dimensoes.height || props.capacidades.altura,
      linhasDaEntrada: contarLinhasDoTexto(entrada.estado.texto),
      linhasDeSugestoes: entrada.estado.sugestoes.length,
    }),
  }
}
