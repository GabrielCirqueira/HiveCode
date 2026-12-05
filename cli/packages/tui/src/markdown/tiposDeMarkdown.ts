export type NivelDeTitulo = 1 | 2 | 3 | 4 | 5 | 6

export type ItemDeListaMarkdown = {
  readonly texto: string
  readonly nivel: number
  readonly numero?: number
  readonly marcada?: boolean
}

export type BlocoDeMarkdown =
  | { readonly tipo: 'titulo'; readonly nivel: NivelDeTitulo; readonly texto: string }
  | { readonly tipo: 'paragrafo'; readonly texto: string }
  | {
      readonly tipo: 'codigo'
      readonly linguagem: string
      readonly conteudo: string
      readonly incompleto?: boolean
    }
  | {
      readonly tipo: 'lista'
      readonly ordenada: boolean
      readonly itens: readonly ItemDeListaMarkdown[]
    }
  | { readonly tipo: 'citacao'; readonly linhas: readonly string[] }
  | {
      readonly tipo: 'tabela'
      readonly cabecalhos: readonly string[]
      readonly linhas: readonly (readonly string[])[]
    }
  | { readonly tipo: 'separador' }
