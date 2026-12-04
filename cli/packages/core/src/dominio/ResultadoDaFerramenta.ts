export type ResultadoDaFerramenta =
  | { readonly tipo: 'sucesso'; readonly saida: string }
  | { readonly tipo: 'falha_esperada'; readonly motivo: string }

