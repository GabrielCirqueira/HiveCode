import type { EventoDoAgente, ModoDeFerramentas } from '@hivecode/core'
import type { AlteracaoVisualDeArquivo, ModoDeDiff } from '@tui/diff/gerarDiffDeArquivo'
import type { AtividadeAtual, GrupoDePasso } from '@tui/estado/reduzirAtividade'
import type { NomeDoTema } from '@tui/temas/TemaDoHivecode'

export type TipoDeItemDeConversa =
  | 'usuario'
  | 'assistente'
  | 'sistema'
  | 'ferramenta'
  | 'grupo_ferramentas'
  | 'diff'
  | 'erro'

export type ItemDeConversa = {
  readonly id: string
  readonly tipo: TipoDeItemDeConversa
  readonly texto: string
  readonly titulo?: string
  readonly compacto?: boolean
  readonly alteracao?: AlteracaoVisualDeArquivo
  readonly grupo?: GrupoDePasso
}

export type AvisoDeStatus = {
  readonly texto: string
  readonly expiraEmMs: number
}

export type EstadoDaInterface = {
  readonly itens: readonly ItemDeConversa[]
  readonly alteracoesDeArquivos: readonly AlteracaoVisualDeArquivo[]
  readonly modoDeDiff: ModoDeDiff
  readonly modoDeFerramentas: ModoDeFerramentas
  readonly textoEmStreaming: string
  readonly ocupado: boolean
  readonly provedorAtivo: string
  readonly modeloAtivo: string
  readonly tituloDaSessao: string
  readonly nomeDoTema: NomeDoTema
  readonly proximoId: number
  readonly ferramentaAtual?: string
  readonly atividade?: AtividadeAtual
  readonly grupoEmAndamento?: GrupoDePasso
  readonly turnoIniciadoEmMs?: number
  readonly tokensNoTurno: number
  readonly passoAtual: number
  readonly saidaArmadaAte?: number
  readonly avisoDeStatus?: AvisoDeStatus
}

export type OpcoesIniciaisDaInterface = {
  readonly provedorInicial: string
  readonly modeloInicial: string
  readonly tituloInicialDaSessao: string
  readonly nomeDoTemaInicial: NomeDoTema
  readonly modoDeFerramentasInicial?: ModoDeFerramentas
  readonly itensIniciais?: readonly ItemDeConversa[]
}

export type AcaoDaInterface =
  | { readonly tipo: 'EnviarEntradaDoUsuario'; readonly texto: string }
  | { readonly tipo: 'AplicarEventoDoAgente'; readonly evento: EventoDoAgente }
  | { readonly tipo: 'RegistrarRespostaDoAssistente'; readonly texto: string }
  | { readonly tipo: 'RegistrarMensagemDeSistema'; readonly texto: string }
  | { readonly tipo: 'FinalizarTurno' }
  | { readonly tipo: 'LimparConversa' }
  | { readonly tipo: 'CarregarItens'; readonly itens: readonly ItemDeConversa[] }
  | {
      readonly tipo: 'AtualizarContexto'
      readonly provedorAtivo?: string
      readonly modeloAtivo?: string
      readonly tituloDaSessao?: string
    }
  | { readonly tipo: 'DefinirTema'; readonly tema: NomeDoTema }
  | { readonly tipo: 'AlternarTema' }
  | { readonly tipo: 'AlternarModoDeDiff' }
  | { readonly tipo: 'AlternarDetalhesUltimoGrupo' }
  | { readonly tipo: 'AlternarDetalhesTodosGrupos' }
  | { readonly tipo: 'ArmarSaida'; readonly ateEmMs: number; readonly aviso: string }
  | { readonly tipo: 'LimparArmacaoDeSaida' }
  | { readonly tipo: 'MostrarAvisoDeStatus'; readonly texto: string; readonly expiraEmMs: number }
