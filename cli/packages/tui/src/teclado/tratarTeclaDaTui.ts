import type { DecisaoDeAprovacao } from '@hivecode/core'
import type { AcaoDeAtalho, MapaDeAtalhos } from '@tui/atalhos/MapaDeAtalhos'
import { resolverAcaoDeAtalho } from '@tui/atalhos/mesclarMapaDeAtalhos'
import type { EstadoDaEntrada } from '@tui/entrada/EstadoDaEntrada'
import {
  ehTextoImprimivel,
  interpretarTeclaDaEntrada,
  type TeclaDoTerminal,
} from '@tui/entrada/interpretarTeclaDaEntrada'
import type { AcaoDaEntrada } from '@tui/entrada/reduzirEntrada'
import type { AcaoDaPaleta } from '@tui/paleta/estadoDaPaleta'

export type SobreposicaoDaTui = 'nenhuma' | 'paleta' | 'ajuda'

export type ContextoDoTeclado = {
  readonly mapa: MapaDeAtalhos
  readonly sobreposicao: SobreposicaoDaTui
  readonly ocupado: boolean
  readonly aguardandoAprovacao: boolean
  readonly obterEntrada: () => EstadoDaEntrada
  readonly totalDeItensDaPaleta: number
  readonly aoEntrada: (acao: AcaoDaEntrada) => void
  readonly aoEnviar: () => void
  readonly aoPaleta: (acao: AcaoDaPaleta) => void
  readonly aoConfirmarPaleta: () => void
  readonly aoExecutarAcao: (acao: AcaoDeAtalho) => void
  readonly aoFecharSobreposicao: () => void
  readonly aoDecidirAprovacao: (decisao: DecisaoDeAprovacao) => void
}

function tratarTeclaDaAjuda(tecla: TeclaDoTerminal, contexto: ContextoDoTeclado): void {
  const acao = resolverAcaoDeAtalho(contexto.mapa, tecla)
  if (acao === 'encerrar' || acao === 'interromper_ou_sair') {
    contexto.aoExecutarAcao(acao)
    return
  }
  contexto.aoFecharSobreposicao()
}

function tratarNavegacaoDaPaleta(tecla: TeclaDoTerminal, contexto: ContextoDoTeclado): boolean {
  if (tecla.name === 'up' || tecla.name === 'down') {
    contexto.aoPaleta({
      tipo: 'Mover',
      passo: tecla.name === 'up' ? -1 : 1,
      total: contexto.totalDeItensDaPaleta,
    })
    return true
  }
  if (tecla.name === 'return' || tecla.name === 'enter') {
    contexto.aoConfirmarPaleta()
    return true
  }
  if (tecla.name === 'backspace') {
    contexto.aoPaleta({ tipo: 'ApagarUltimo' })
    return true
  }
  if (ehTextoImprimivel(tecla)) {
    contexto.aoPaleta({ tipo: 'Digitar', texto: tecla.sequence })
    return true
  }
  return false
}

function tratarTeclaDaPaleta(tecla: TeclaDoTerminal, contexto: ContextoDoTeclado): void {
  const acaoGlobal = resolverAcaoDeAtalho(contexto.mapa, tecla)
  if (acaoGlobal === 'encerrar' || acaoGlobal === 'interromper_ou_sair') {
    contexto.aoExecutarAcao(acaoGlobal)
    return
  }
  if (acaoGlobal === 'abrir_paleta' || tecla.name === 'escape') {
    contexto.aoFecharSobreposicao()
    return
  }
  tratarNavegacaoDaPaleta(tecla, contexto)
}

function tratarTeclaDeAprovacao(tecla: TeclaDoTerminal, contexto: ContextoDoTeclado): void {
  const acao = resolverAcaoDeAtalho(contexto.mapa, tecla)
  if (acao === 'encerrar' || acao === 'interromper_ou_sair') {
    contexto.aoExecutarAcao(acao)
    return
  }
  const teclaUnica = tecla.name.toLowerCase()
  if (teclaUnica === 's' || teclaUnica === 'y') {
    contexto.aoDecidirAprovacao('permitir_uma_vez')
    return
  }
  if (teclaUnica === 'a') {
    contexto.aoDecidirAprovacao('permitir_sempre')
    return
  }
  if (teclaUnica === 'n' || teclaUnica === 'escape') {
    contexto.aoDecidirAprovacao('negar')
  }
}

function tratarTeclaDaEntradaOuGlobal(tecla: TeclaDoTerminal, contexto: ContextoDoTeclado): void {
  if (!contexto.ocupado) {
    const comando = interpretarTeclaDaEntrada(tecla, contexto.obterEntrada())
    if (comando.tipo === 'acao') {
      contexto.aoEntrada(comando.acao)
      return
    }
    if (comando.tipo === 'enviar') {
      contexto.aoEnviar()
      return
    }
  }
  const acao = resolverAcaoDeAtalho(contexto.mapa, tecla)
  if (acao) {
    contexto.aoExecutarAcao(acao)
  }
}

export function tratarTeclaDaTui(tecla: TeclaDoTerminal, contexto: ContextoDoTeclado): void {
  if (contexto.aguardandoAprovacao) {
    tratarTeclaDeAprovacao(tecla, contexto)
    return
  }
  if (contexto.sobreposicao === 'ajuda') {
    tratarTeclaDaAjuda(tecla, contexto)
    return
  }
  if (contexto.sobreposicao === 'paleta') {
    tratarTeclaDaPaleta(tecla, contexto)
    return
  }
  tratarTeclaDaEntradaOuGlobal(tecla, contexto)
}
