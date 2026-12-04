export type EstadoAnteriorDeArquivo =
  | { readonly existia: true; readonly conteudo: string }
  | { readonly existia: false }

export type AlteracaoDeArquivo = {
  readonly sessaoId: string
  readonly caminho: string
  readonly estadoAnterior: EstadoAnteriorDeArquivo
  readonly registradoEmUtc: string
}

export type ArquivoDesfeito = {
  readonly caminho: string
  readonly acao: 'restaurado' | 'removido'
}

export type ResultadoDeDesfazer =
  | {
      readonly tipo: 'desfeito'
      readonly caminho: string
      readonly acao: 'restaurado' | 'removido'
    }
  | { readonly tipo: 'nada_a_desfazer' }
