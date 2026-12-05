export type EventoDoAgente =
  | { readonly tipo: 'TextoRecebido'; readonly trecho: string }
  | { readonly tipo: 'RespostaReiniciada' }
  | { readonly tipo: 'FerramentaIniciada'; readonly nome: string }
  | { readonly tipo: 'FerramentaConcluida'; readonly nome: string; readonly sucesso: boolean }
  | { readonly tipo: 'ProvedorTrocado'; readonly de: string; readonly para: string }
  | { readonly tipo: 'AprovacaoSolicitada'; readonly acao: string; readonly detalhe: string }
  | {
      readonly tipo: 'ArquivoAlterado'
      readonly caminho: string
      readonly conteudoAnterior: string
      readonly conteudoNovo: string
      readonly criado: boolean
    }
  | { readonly tipo: 'ErroOcorrido'; readonly mensagem: string }
