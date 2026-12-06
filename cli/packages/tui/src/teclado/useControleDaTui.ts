import type { PedidoDeAprovacao } from '@hivecode/core'
import type { ScrollBoxRenderable } from '@opentui/core'
import { useTerminalDimensions } from '@opentui/react'
import { useConversasPorAba } from '@tui/abas/useConversasPorAba'
import { resolverModoDeAnimacao } from '@tui/animacao/quadrosDeAnimacao'
import { DESCRICAO_DAS_ACOES, type MapaDeAtalhos } from '@tui/atalhos/MapaDeAtalhos'
import { listarAtalhosParaAjuda, mesclarMapaDeAtalhos } from '@tui/atalhos/mesclarMapaDeAtalhos'
import { calcularAlturaDoDialogoDeAprovacao } from '@tui/componentes/DialogoDeAprovacao'
import { contarLinhasDoTexto } from '@tui/entrada/EstadoDaEntrada'
import type { ComandoSugerivel } from '@tui/entrada/sugestoesDaEntrada'
import { type ControleDaEntrada, useEntradaAvancada } from '@tui/entrada/useEntradaAvancada'
import {
  calcularLayoutDoTerminal,
  type LayoutDoTerminal,
} from '@tui/layout/calcularLayoutDoTerminal'
import { filtrarItensDaPaleta, montarItensDaPaleta } from '@tui/paleta/itensDaPaleta'
import { useSelecaoECopia } from '@tui/selecao/useSelecaoECopia'
import { useSessoesNaTui } from '@tui/sessoes/useSessoesNaTui'
import type { ControleDaTui, PropriedadesDaAplicacaoTui } from '@tui/teclado/tiposDoControleDaTui'
import { useAprovacaoDaTui } from '@tui/teclado/useAprovacaoDaTui'
import { useAtalhosDaTui } from '@tui/teclado/useAtalhosDaTui'
import { usePainelLateral } from '@tui/teclado/usePainelLateral'
import { useSobreposicoes } from '@tui/teclado/useSobreposicoes'
import { obterTema } from '@tui/temas/obterTema'
import { type RefObject, useEffect, useMemo, useRef } from 'react'

export type { ControleDaTui, PropriedadesDaAplicacaoTui }

const SEM_COMANDOS: readonly ComandoSugerivel[] = []

function useMapaDeAtalhos(
  atalhosPersonalizados: unknown,
  registrarAviso: (texto: string) => void,
): MapaDeAtalhos {
  const resultado = useMemo(
    () => mesclarMapaDeAtalhos(atalhosPersonalizados),
    [atalhosPersonalizados],
  )
  const avisosEmitidosRef = useRef(new Set<string>())
  const registrarRef = useRef(registrarAviso)
  registrarRef.current = registrarAviso
  useEffect(() => {
    for (const aviso of resultado.avisos) {
      if (!avisosEmitidosRef.current.has(aviso)) {
        avisosEmitidosRef.current.add(aviso)
        registrarRef.current(aviso)
      }
    }
  }, [resultado])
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
    ...(props.itensIniciais !== undefined ? { itensIniciais: props.itensIniciais } : {}),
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
  const temaMontadoRef = useRef(conversa.estado.nomeDoTema)
  useEffect(() => {
    if (temaMontadoRef.current !== conversa.estado.nomeDoTema) {
      temaMontadoRef.current = conversa.estado.nomeDoTema
      props.aoSalvarTema?.(conversa.estado.nomeDoTema)
    }
  }, [conversa.estado.nomeDoTema, props.aoSalvarTema])
  return { conversa, entrada, sobreposicoes, mapa, painel, aprovacao, selecao }
}

function montarLayoutAtual(
  props: PropriedadesDaAplicacaoTui,
  dimensoes: { readonly width: number; readonly height: number },
  entrada: ControleDaEntrada,
  opcoes: {
    readonly painelAberto: boolean
    readonly atividadeVisivel: boolean
    readonly pedidoDeAprovacao?: PedidoDeAprovacao
  },
): LayoutDoTerminal {
  const largura = dimensoes.width || props.capacidades.largura
  const linhasDaAprovacao = opcoes.pedidoDeAprovacao
    ? calcularAlturaDoDialogoDeAprovacao(opcoes.pedidoDeAprovacao, largura)
    : undefined
  return calcularLayoutDoTerminal({
    largura,
    altura: dimensoes.height || props.capacidades.altura,
    linhasDaEntrada: contarLinhasDoTexto(entrada.estado.texto),
    linhasDeSugestoes: entrada.estado.sugestoes.length,
    painelAberto: opcoes.painelAberto,
    ...(opcoes.atividadeVisivel ? { atividadeVisivel: true } : {}),
    ...(opcoes.pedidoDeAprovacao ? { aprovacaoVisivel: true } : {}),
    ...(linhasDaAprovacao !== undefined ? { linhasDaAprovacao } : {}),
  })
}

export function useControleDaTui(
  props: PropriedadesDaAplicacaoTui,
  referenciaRolagem: RefObject<ScrollBoxRenderable | null>,
): ControleDaTui {
  const comandos = props.comandos ?? SEM_COMANDOS
  const dimensoes = useTerminalDimensions()
  const n = useNucleoDaTui(props, comandos)
  const itensDaPaleta = useMemo(
    () =>
      filtrarItensDaPaleta(
        montarItensDaPaleta(comandos, n.mapa, DESCRICAO_DAS_ACOES),
        n.sobreposicoes.paleta.consulta,
      ),
    [comandos, n.mapa, n.sobreposicoes.paleta.consulta],
  )
  const { carregarSessoes, sessoesFiltradas } = useSessoesNaTui(
    props.listarSessoes,
    n.sobreposicoes.seletorDeSessoes,
    props.diretorioDoProjeto,
  )
  const opcoesAtalhos = {
    mapa: n.mapa,
    conversa: n.conversa,
    entrada: n.entrada,
    sobreposicoes: n.sobreposicoes,
    itensDaPaleta,
    sessoesFiltradas,
    aoAbrirSessoes: carregarSessoes,
    referenciaRolagem,
    aoEncerrar: props.aoEncerrar,
    alternarPainel: n.painel.alternar,
    aguardandoAprovacao: n.aprovacao.pedido !== undefined,
    aoDecidirAprovacao: n.aprovacao.decidir,
    temSelecao: n.selecao.temSelecao,
    aoCopiarSelecao: n.selecao.copiarSelecao,
    ...(props.obterAgoraEmMs !== undefined ? { obterAgoraEmMs: props.obterAgoraEmMs } : {}),
  }
  useAtalhosDaTui(opcoesAtalhos)
  return montarRetornoDoControle(props, dimensoes, n, { itensDaPaleta, sessoesFiltradas })
}

function montarRetornoDoControle(
  props: PropriedadesDaAplicacaoTui,
  dimensoes: { readonly width: number; readonly height: number },
  n: ReturnType<typeof useNucleoDaTui>,
  listas: Pick<ControleDaTui, 'itensDaPaleta' | 'sessoesFiltradas'>,
): ControleDaTui {
  return {
    conversa: n.conversa,
    entrada: n.entrada,
    sobreposicoes: n.sobreposicoes,
    painel: n.painel,
    pedidoDeAprovacao: n.aprovacao.pedido,
    ...listas,
    copiarTexto: n.selecao.copiarTexto,
    modoDeAnimacoes: resolverModoDeAnimacao(props.animacoes ?? 'completas', props.ambiente ?? {}),
    limiteDePassos: props.limiteDePassos ?? 20,
    ...(props.perfilWeb !== undefined ? { perfilWeb: props.perfilWeb } : {}),
    ...(props.obterEstadoDaWeb !== undefined ? { obterEstadoDaWeb: props.obterEstadoDaWeb } : {}),
    tema: obterTema(n.conversa.estado.nomeDoTema, props.capacidades),
    ajudaDeAtalhos: listarAtalhosParaAjuda(n.mapa),
    layout: montarLayoutAtual(props, dimensoes, n.entrada, {
      painelAberto: n.painel.aberto,
      atividadeVisivel:
        n.conversa.estado.ocupado ||
        n.conversa.estado.atividade !== undefined ||
        n.aprovacao.pedido !== undefined,
      ...(n.aprovacao.pedido ? { pedidoDeAprovacao: n.aprovacao.pedido } : {}),
    }),
  }
}
