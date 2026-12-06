export type MotivoDeTrocaDeProvedor =
  | 'limite'
  | 'chave_invalida'
  | 'erro_temporario'
  | 'erro_do_provedor'
  | 'modelo_inexistente'
  | 'tokens_excedidos'
  | 'sem_suporte_a_ferramentas'
  | 'preferencia_do_usuario'

export type EventoDoAgente =
  | { readonly tipo: 'TextoRecebido'; readonly trecho: string }
  | { readonly tipo: 'RespostaReiniciada' }
  | { readonly tipo: 'ProvedorEmUso'; readonly provedorId: string; readonly modelo: string }
  | {
      readonly tipo: 'FerramentaIniciada'
      readonly nome: string
      readonly alvo?: string
      readonly tokensDaChamada?: number
    }
  | {
      readonly tipo: 'FerramentaConcluida'
      readonly nome: string
      readonly sucesso: boolean
      readonly alvo?: string
      readonly motivo?: string
      readonly saidaResumida?: string
    }
  | {
      readonly tipo: 'ProvedorTrocado'
      readonly de: string
      readonly para: string
      readonly modeloDe: string
      readonly modeloPara: string
      readonly motivo: MotivoDeTrocaDeProvedor
      readonly voltaEmSegundos?: number
    }
  | { readonly tipo: 'AprovacaoSolicitada'; readonly acao: string; readonly detalhe: string }
  | {
      readonly tipo: 'ArquivoAlterado'
      readonly caminho: string
      readonly conteudoAnterior: string
      readonly conteudoNovo: string
      readonly criado: boolean
    }
  | { readonly tipo: 'ErroOcorrido'; readonly mensagem: string }
