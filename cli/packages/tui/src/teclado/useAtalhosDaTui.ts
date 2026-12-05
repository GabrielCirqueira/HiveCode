import type { DecisaoDeAprovacao, ResumoDeSessao } from '@hivecode/core'
import type { ScrollBoxRenderable } from '@opentui/core'
import type { ControleDasConversasPorAba } from '@tui/abas/useConversasPorAba'
import type { AcaoDeAtalho, MapaDeAtalhos } from '@tui/atalhos/MapaDeAtalhos'
import { prepararEnvioDaEntrada } from '@tui/entrada/prepararEnvioDaEntrada'
import type { ControleDaEntrada } from '@tui/entrada/useEntradaAvancada'
import type { ItemDaPaleta } from '@tui/paleta/itensDaPaleta'
import { criarAcoesDeAtalho, executarItemDaPaleta } from '@tui/teclado/criarAcoesDeAtalho'
import { decidirAcaoDoCtrlC } from '@tui/teclado/decidirAcaoDoCtrlC'
import type { ContextoDoTeclado } from '@tui/teclado/tratarTeclaDaTui'
import type { ControleDeSobreposicoes } from '@tui/teclado/useSobreposicoes'
import { useTecladoDaTui } from '@tui/teclado/useTecladoDaTui'
import type { RefObject } from 'react'

export type DependenciasDosAtalhosDaTui = {
  readonly mapa: MapaDeAtalhos
  readonly conversa: ControleDasConversasPorAba
  readonly entrada: ControleDaEntrada
  readonly sobreposicoes: ControleDeSobreposicoes
  readonly itensDaPaleta: readonly ItemDaPaleta[]
  readonly sessoesFiltradas?: readonly ResumoDeSessao[]
  readonly aoAbrirSessoes?: () => void
  readonly referenciaRolagem: RefObject<ScrollBoxRenderable | null>
  readonly aoEncerrar: () => void
  readonly alternarPainel: () => void
  readonly aguardandoAprovacao: boolean
  readonly aoDecidirAprovacao: (decisao: DecisaoDeAprovacao) => void
  readonly obterAgoraEmMs?: () => number
  readonly temSelecao?: () => boolean
  readonly aoCopiarSelecao?: () => void
}

type AcoesDaTui = Readonly<Record<AcaoDeAtalho, () => void>>

type ApoioDasAcoes = {
  readonly enviarComando: (texto: string) => void
  readonly preencherEntrada: (texto: string) => void
}

function criarApoioDasAcoes(deps: DependenciasDosAtalhosDaTui): ApoioDasAcoes {
  return {
    enviarComando: (texto) => {
      if (!deps.conversa.estado.ocupado) {
        deps.conversa.enviarEntrada(texto)
      }
    },
    preencherEntrada: (texto) => deps.entrada.despachar({ tipo: 'Substituir', texto }),
  }
}

function executarCtrlC(deps: DependenciasDosAtalhosDaTui): void {
  const agoraEmMs = (deps.obterAgoraEmMs ?? Date.now)()
  const entradaAtual = deps.entrada.obterEstado().texto
  const decisao = decidirAcaoDoCtrlC({
    temSelecao: deps.temSelecao?.() ?? false,
    ocupado: deps.conversa.estado.ocupado,
    entradaVazia: entradaAtual.length === 0,
    ...(deps.conversa.estado.saidaArmadaAte !== undefined
      ? { saidaArmadaAte: deps.conversa.estado.saidaArmadaAte }
      : {}),
    agoraEmMs,
  })
  switch (decisao.tipo) {
    case 'copiar_selecao':
      deps.aoCopiarSelecao?.()
      return
    case 'interromper':
      deps.conversa.interromper()
      return
    case 'limpar_entrada':
      deps.entrada.despachar({ tipo: 'Limpar' })
      return
    case 'armar_saida':
      deps.conversa.armarSaida(decisao.armadaAte, decisao.aviso)
      return
    case 'sair':
      deps.aoEncerrar()
      return
  }
}

function criarAcoesDaTui(deps: DependenciasDosAtalhosDaTui, apoio: ApoioDasAcoes): AcoesDaTui {
  return criarAcoesDeAtalho({
    ...apoio,
    alternarTema: deps.conversa.alternarTema,
    alternarModoDeDiff: deps.conversa.alternarModoDeDiff,
    alternarPainel: deps.alternarPainel,
    alternarDetalhes: deps.conversa.alternarDetalhesUltimoGrupo,
    alternarTodosDetalhes: deps.conversa.alternarDetalhesTodosGrupos,
    copiarSelecao: () => deps.aoCopiarSelecao?.(),
    interromper: deps.conversa.interromper,
    interromperOuSair: () => executarCtrlC(deps),
    encerrar: () => {
      if (deps.entrada.obterEstado().texto.length === 0) {
        deps.aoEncerrar()
      }
    },
    rolar: (delta) => deps.referenciaRolagem.current?.scrollBy(delta),
    abrirPaleta: deps.sobreposicoes.abrirPaleta,
    abrirSessoes: () => {
      deps.aoAbrirSessoes?.()
      deps.sobreposicoes.abrirSessoes()
    },
    abrirAjuda: deps.sobreposicoes.abrirAjuda,
    criarAba: deps.conversa.criarAba,
    fecharAba: deps.conversa.fecharAbaAtiva,
    abaSeguinte: deps.conversa.abaSeguinte,
    abaAnterior: deps.conversa.abaAnterior,
  })
}

function enviarEntradaAtual(deps: DependenciasDosAtalhosDaTui): void {
  const envio = prepararEnvioDaEntrada(deps.entrada.obterEstado())
  if (!envio) {
    return
  }
  deps.entrada.despachar({ tipo: 'ConfirmarEnvio', texto: envio.texto })
  deps.conversa.enviarEntrada(envio.texto, envio.exibicao)
}

function confirmarItemSelecionado(
  deps: DependenciasDosAtalhosDaTui,
  acoes: AcoesDaTui,
  apoio: ApoioDasAcoes,
): void {
  const item = deps.itensDaPaleta[deps.sobreposicoes.paleta.indice]
  deps.sobreposicoes.fechar()
  if (item) {
    executarItemDaPaleta(item, acoes, apoio)
  }
}

function criarContextoDoTeclado(
  deps: DependenciasDosAtalhosDaTui,
  acoes: AcoesDaTui,
  apoio: ApoioDasAcoes,
): ContextoDoTeclado {
  return {
    mapa: deps.mapa,
    sobreposicao: deps.sobreposicoes.sobreposicao,
    ocupado: deps.conversa.estado.ocupado,
    aguardandoAprovacao: deps.aguardandoAprovacao,
    obterEntrada: deps.entrada.obterEstado,
    totalDeItensDaPaleta: deps.itensDaPaleta.length,
    totalDeSessoes: deps.sessoesFiltradas?.length ?? 0,
    aoEntrada: deps.entrada.despachar,
    aoEnviar: () => enviarEntradaAtual(deps),
    aoPaleta: deps.sobreposicoes.despacharPaleta,
    aoConfirmarPaleta: () => confirmarItemSelecionado(deps, acoes, apoio),
    aoSeletorDeSessoes: deps.sobreposicoes.despacharSeletorDeSessoes,
    aoConfirmarSessao: () => {
      const escolhida = deps.sessoesFiltradas?.[deps.sobreposicoes.seletorDeSessoes.indice]
      deps.sobreposicoes.fechar()
      if (escolhida) {
        apoio.enviarComando(`/sessoes ${escolhida.id}`)
      }
    },
    aoExecutarAcao: (acao) => acoes[acao](),
    aoFecharSobreposicao: deps.sobreposicoes.fechar,
    aoDecidirAprovacao: deps.aoDecidirAprovacao,
  }
}

export function useAtalhosDaTui(deps: DependenciasDosAtalhosDaTui): void {
  const apoio = criarApoioDasAcoes(deps)
  const acoes = criarAcoesDaTui(deps, apoio)
  useTecladoDaTui(criarContextoDoTeclado(deps, acoes, apoio))
}
