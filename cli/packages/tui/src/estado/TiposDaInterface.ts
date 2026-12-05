import type { EventoDoAgente } from '@hivecode/core'
import type { AlteracaoVisualDeArquivo, ModoDeDiff } from '@tui/diff/gerarDiffDeArquivo'
import type { NomeDoTema } from '@tui/temas/TemaDoHivecode'

export type TipoDeItemDeConversa =
  | 'usuario'
  | 'assistente'
  | 'sistema'
  | 'ferramenta'
  | 'diff'
  | 'erro'

export type ItemDeConversa = {
  readonly id: string
  readonly tipo: TipoDeItemDeConversa
  readonly texto: string
  readonly titulo?: string
  readonly alteracao?: AlteracaoVisualDeArquivo
}

export type EstadoDaInterface = {
  readonly itens: readonly ItemDeConversa[]
  readonly alteracoesDeArquivos: readonly AlteracaoVisualDeArquivo[]
  readonly modoDeDiff: ModoDeDiff
  readonly textoEmStreaming: string
  readonly ocupado: boolean
  readonly provedorAtivo: string
  readonly modeloAtivo: string
  readonly tituloDaSessao: string
  readonly nomeDoTema: NomeDoTema
  readonly proximoId: number
  readonly ferramentaAtual?: string
}

export type OpcoesIniciaisDaInterface = {
  readonly provedorInicial: string
  readonly modeloInicial: string
  readonly tituloInicialDaSessao: string
  readonly nomeDoTemaInicial: NomeDoTema
}

export type AcaoDaInterface =
  | { readonly tipo: 'EnviarEntradaDoUsuario'; readonly texto: string }
  | { readonly tipo: 'AplicarEventoDoAgente'; readonly evento: EventoDoAgente }
  | { readonly tipo: 'RegistrarRespostaDoAssistente'; readonly texto: string }
  | { readonly tipo: 'RegistrarMensagemDeSistema'; readonly texto: string }
  | { readonly tipo: 'FinalizarTurno' }
  | { readonly tipo: 'LimparConversa' }
  | {
      readonly tipo: 'AtualizarContexto'
      readonly provedorAtivo?: string
      readonly modeloAtivo?: string
      readonly tituloDaSessao?: string
    }
  | { readonly tipo: 'DefinirTema'; readonly tema: NomeDoTema }
  | { readonly tipo: 'AlternarTema' }
  | { readonly tipo: 'AlternarModoDeDiff' }
