import type { DecisaoDeAprovacao } from '@hivecode/core'
import type { ScrollBoxRenderable } from '@opentui/core'
import type { ControleDasConversasPorAba } from '@tui/abas/useConversasPorAba'
import type { AcaoDeAtalho, MapaDeAtalhos } from '@tui/atalhos/MapaDeAtalhos'
import { prepararEnvioDaEntrada } from '@tui/entrada/prepararEnvioDaEntrada'
import type { ControleDaEntrada } from '@tui/entrada/useEntradaAvancada'
import type { ItemDaPaleta } from '@tui/paleta/itensDaPaleta'
import { criarAcoesDeAtalho, executarItemDaPaleta } from '@tui/teclado/criarAcoesDeAtalho'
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
  readonly referenciaRolagem: RefObject<ScrollBoxRenderable | null>
  readonly aoEncerrar: () => void
  readonly alternarPainel: () => void
  readonly aguardandoAprovacao: boolean
  readonly aoDecidirAprovacao: (decisao: DecisaoDeAprovacao) => void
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

function criarAcoesDaTui(deps: DependenciasDosAtalhosDaTui, apoio: ApoioDasAcoes): AcoesDaTui {
  return criarAcoesDeAtalho({
    ...apoio,
    alternarTema: deps.conversa.alternarTema,
    alternarModoDeDiff: deps.conversa.alternarModoDeDiff,
    alternarPainel: deps.alternarPainel,
    alternarDetalhes: deps.conversa.alternarDetalhesUltimoGrupo,
    alternarTodosDetalhes: deps.conversa.alternarDetalhesTodosGrupos,
    interromper: deps.conversa.interromper,
    encerrar: deps.aoEncerrar,
    rolar: (delta) => deps.referenciaRolagem.current?.scrollBy(delta),
    abrirPaleta: deps.sobreposicoes.abrirPaleta,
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
    aoEntrada: deps.entrada.despachar,
    aoEnviar: () => enviarEntradaAtual(deps),
    aoPaleta: deps.sobreposicoes.despacharPaleta,
    aoConfirmarPaleta: () => confirmarItemSelecionado(deps, acoes, apoio),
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
