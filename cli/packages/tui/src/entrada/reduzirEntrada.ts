import { colarNaEntrada } from '@tui/entrada/colagemGrande'
import type { EstadoDaEntrada, SugestaoDeEntrada } from '@tui/entrada/EstadoDaEntrada'
import {
  apagarAntesDoCursor,
  apagarDepoisDoCursor,
  type DirecaoDoCursor,
  inserirTextoNoCursor,
  limparTextoDaEntrada,
  moverCursor,
  substituirTextoInteiro,
} from '@tui/entrada/editarTexto'
import {
  navegarNoHistorico,
  registrarNoHistorico,
  type SentidoDoHistorico,
} from '@tui/entrada/historicoDaEntrada'
import { aceitarSugestaoSelecionada, moverSelecaoDeSugestao } from '@tui/entrada/sugestoesDaEntrada'

export type AcaoDaEntrada =
  | { readonly tipo: 'Inserir'; readonly texto: string }
  | { readonly tipo: 'Colar'; readonly conteudo: string }
  | { readonly tipo: 'ApagarAntes' }
  | { readonly tipo: 'SubstituirBarraPorNovaLinha' }
  | { readonly tipo: 'ApagarDepois' }
  | { readonly tipo: 'MoverCursor'; readonly direcao: DirecaoDoCursor }
  | { readonly tipo: 'NavegarHistorico'; readonly sentido: SentidoDoHistorico }
  | { readonly tipo: 'NavegarSugestoes'; readonly passo: 1 | -1 }
  | { readonly tipo: 'AceitarSugestao' }
  | { readonly tipo: 'DefinirSugestoes'; readonly sugestoes: readonly SugestaoDeEntrada[] }
  | { readonly tipo: 'FecharSugestoes' }
  | { readonly tipo: 'Limpar' }
  | { readonly tipo: 'Substituir'; readonly texto: string }
  | { readonly tipo: 'ConfirmarEnvio'; readonly texto: string }

function definirSugestoes(
  estado: EstadoDaEntrada,
  sugestoes: readonly SugestaoDeEntrada[],
): EstadoDaEntrada {
  return { ...estado, sugestoes, indiceDaSugestao: 0 }
}

function confirmarEnvio(estado: EstadoDaEntrada, texto: string): EstadoDaEntrada {
  return registrarNoHistorico(limparTextoDaEntrada(estado), texto)
}

export function reduzirEntrada(estado: EstadoDaEntrada, acao: AcaoDaEntrada): EstadoDaEntrada {
  switch (acao.tipo) {
    case 'Inserir':
      return inserirTextoNoCursor(estado, acao.texto)
    case 'Colar':
      return colarNaEntrada(estado, acao.conteudo)
    case 'ApagarAntes':
      return apagarAntesDoCursor(estado)
    case 'SubstituirBarraPorNovaLinha':
      return inserirTextoNoCursor(apagarAntesDoCursor(estado), '\n')
    case 'ApagarDepois':
      return apagarDepoisDoCursor(estado)
    case 'MoverCursor':
      return moverCursor(estado, acao.direcao)
    case 'NavegarHistorico':
      return navegarNoHistorico(estado, acao.sentido)
    case 'NavegarSugestoes':
      return moverSelecaoDeSugestao(estado, acao.passo)
    case 'AceitarSugestao':
      return aceitarSugestaoSelecionada(estado)
    case 'DefinirSugestoes':
      return definirSugestoes(estado, acao.sugestoes)
    case 'FecharSugestoes':
      return definirSugestoes(estado, [])
    case 'Limpar':
      return limparTextoDaEntrada(estado)
    case 'Substituir':
      return substituirTextoInteiro(estado, acao.texto)
    case 'ConfirmarEnvio':
      return confirmarEnvio(estado, acao.texto)
  }
}
