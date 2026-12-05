import type { BarramentoDeEventos, ModoDeFerramentas, PedidoDeAprovacao } from '@hivecode/core'
import type { ScrollBoxRenderable } from '@opentui/core'
import { useTerminalDimensions } from '@opentui/react'
import {
  type ControleDasConversasPorAba,
  type CriadorDeAbaBackend,
  type EnviadorDeEntradaPorAba,
  useConversasPorAba,
} from '@tui/abas/useConversasPorAba'
import type { AmbienteDeCopia } from '@tui/areaDeTransferencia/construirSequenciaOsc52'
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
  calcularLayoutDoTerminal,
  type LayoutDoTerminal,
} from '@tui/layout/calcularLayoutDoTerminal'
import {
  filtrarItensDaPaleta,
  type ItemDaPaleta,
  montarItensDaPaleta,
} from '@tui/paleta/itensDaPaleta'
import { useSelecaoECopia } from '@tui/selecao/useSelecaoECopia'
import { type PonteDeAprovacaoDaTui, useAprovacaoDaTui } from '@tui/teclado/useAprovacaoDaTui'
import { useAtalhosDaTui } from '@tui/teclado/useAtalhosDaTui'
import {
  type ControleDoPainelLateral,
  type FonteDoPainelLateral,
  usePainelLateral,
} from '@tui/teclado/usePainelLateral'
import { type ControleDeSobreposicoes, useSobreposicoes } from '@tui/teclado/useSobreposicoes'
import { obterTema } from '@tui/temas/obterTema'
import type { CapacidadesDoTerminal, NomeDoTema, TemaDoHivecode } from '@tui/temas/TemaDoHivecode'
import { type RefObject, useEffect, useMemo, useRef } from 'react'

export type PropriedadesDaAplicacaoTui = {
  readonly barramento: BarramentoDeEventos
  readonly capacidades: CapacidadesDoTerminal
  readonly ambiente?: AmbienteDeCopia
  readonly provedorInicial: string
  readonly modeloInicial: string
  readonly tituloInicialDaSessao: string
  readonly abaInicialId: string
  readonly temaInicial?: NomeDoTema
  readonly modoDeFerramentasInicial?: ModoDeFerramentas
  readonly copiarAoSelecionar?: boolean
  readonly comandos?: readonly ComandoSugerivel[]
  readonly sugerirArquivos?: SugestorDeArquivos
  readonly atalhosPersonalizados?: unknown
  readonly fonteDoPainel?: FonteDoPainelLateral
  readonly ponteDeAprovacao?: PonteDeAprovacaoDaTui
  readonly obterAgoraEmMs?: () => number
  readonly aoEnviarEntrada: EnviadorDeEntradaPorAba
  readonly aoCriarAbaBackend: CriadorDeAbaBackend
  readonly aoEncerrar: () => void
}

export type ControleDaTui = {
  readonly conversa: ControleDasConversasPorAba
  readonly entrada: ControleDaEntrada
  readonly sobreposicoes: ControleDeSobreposicoes
  readonly painel: ControleDoPainelLateral
  readonly pedidoDeAprovacao: PedidoDeAprovacao | undefined
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
  readonly itensDaPaleta: readonly ItemDaPaleta[]
  readonly ajudaDeAtalhos: readonly LinhaDeAjudaDeAtalho[]
  readonly copiarTexto: (texto: string) => void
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

function useNucleoDaTui(props: PropriedadesDaAplicacaoTui, comandos: readonly ComandoSugerivel[]) {
  const copiarRef = useRef<(texto: string) => void>(() => {})
  const conversa = useConversasPorAba({
    barramento: props.barramento,
    provedorInicial: props.provedorInicial,
    modeloInicial: props.modeloInicial,
    tituloInicialDaSessao: props.tituloInicialDaSessao,
    abaInicialId: props.abaInicialId,
    nomeDoTemaInicial: props.temaInicial ?? props.capacidades.temaSugerido,
    ...(props.modoDeFerramentasInicial !== undefined
      ? { modoDeFerramentasInicial: props.modoDeFerramentasInicial }
      : {}),
    aoEnviarEntrada: props.aoEnviarEntrada,
    aoCriarAbaBackend: props.aoCriarAbaBackend,
    aoEncerrar: props.aoEncerrar,
    aoCopiarTexto: (texto) => copiarRef.current(texto),
  })
  const selecao = useSelecaoECopia({
    copiarAoSelecionar: props.copiarAoSelecionar ?? true,
    ...(props.ambiente ? { ambiente: props.ambiente } : {}),
    mostrarAvisoDeStatus: conversa.mostrarAvisoDeStatus,
    ...(props.obterAgoraEmMs ? { obterAgoraEmMs: props.obterAgoraEmMs } : {}),
  })
  copiarRef.current = selecao.copiarTexto
  const entrada = useEntradaAvancada({
    comandos,
    ...(props.sugerirArquivos ? { sugerirArquivos: props.sugerirArquivos } : {}),
  })
  const sobreposicoes = useSobreposicoes()
  const mapa = useMapaDeAtalhos(props.atalhosPersonalizados, conversa.registrarMensagemDeSistema)
  const painel = usePainelLateral(props.fonteDoPainel)
  const aprovacao = useAprovacaoDaTui(props.ponteDeAprovacao)
  return { conversa, entrada, sobreposicoes, mapa, painel, aprovacao, selecao }
}

function montarLayoutAtual(
  props: PropriedadesDaAplicacaoTui,
  dimensoes: { readonly width: number; readonly height: number },
  entrada: ControleDaEntrada,
  painelAberto: boolean,
): LayoutDoTerminal {
  return calcularLayoutDoTerminal({
    largura: dimensoes.width || props.capacidades.largura,
    altura: dimensoes.height || props.capacidades.altura,
    linhasDaEntrada: contarLinhasDoTexto(entrada.estado.texto),
    linhasDeSugestoes: entrada.estado.sugestoes.length,
    painelAberto,
  })
}

export function useControleDaTui(
  props: PropriedadesDaAplicacaoTui,
  referenciaRolagem: RefObject<ScrollBoxRenderable | null>,
): ControleDaTui {
  const comandos = props.comandos ?? SEM_COMANDOS
  const dimensoes = useTerminalDimensions()
  const nucleo = useNucleoDaTui(props, comandos)
  const { conversa, entrada, sobreposicoes, mapa, painel, aprovacao, selecao } = nucleo
  const itensDaPaleta = useMemo(
    () =>
      filtrarItensDaPaleta(
        montarItensDaPaleta(comandos, mapa, DESCRICAO_DAS_ACOES),
        sobreposicoes.paleta.consulta,
      ),
    [comandos, mapa, sobreposicoes.paleta.consulta],
  )

  useAtalhosDaTui({
    mapa,
    conversa,
    entrada,
    sobreposicoes,
    itensDaPaleta,
    referenciaRolagem,
    aoEncerrar: props.aoEncerrar,
    alternarPainel: painel.alternar,
    aguardandoAprovacao: aprovacao.pedido !== undefined,
    aoDecidirAprovacao: aprovacao.decidir,
    temSelecao: selecao.temSelecao,
    aoCopiarSelecao: selecao.copiarSelecao,
    ...(props.obterAgoraEmMs !== undefined ? { obterAgoraEmMs: props.obterAgoraEmMs } : {}),
  })

  return {
    conversa,
    entrada,
    sobreposicoes,
    painel,
    pedidoDeAprovacao: aprovacao.pedido,
    itensDaPaleta,
    copiarTexto: selecao.copiarTexto,
    tema: obterTema(conversa.estado.nomeDoTema, props.capacidades),
    ajudaDeAtalhos: listarAtalhosParaAjuda(mapa),
    layout: montarLayoutAtual(props, dimensoes, entrada, painel.aberto),
  }
}
