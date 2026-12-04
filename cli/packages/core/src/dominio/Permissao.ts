export type DecisaoDeAprovacao = 'permitir_uma_vez' | 'permitir_sempre' | 'negar'

export type PedidoDeAprovacao = {
  readonly acao: string
  readonly alvo: string
  readonly detalhe: string
}

export type AcaoDePermissao = 'permitir' | 'negar' | 'perguntar'

export type TipoDeAlvoDePermissao = 'caminho' | 'comando'

export type RegraDePermissao = {
  readonly ferramenta: string
  readonly tipoDeAlvo: TipoDeAlvoDePermissao
  readonly padrao: string
  readonly acao: AcaoDePermissao
}

export type ConsultaDePermissao = {
  readonly ferramenta: string
  readonly tipoDeAlvo: TipoDeAlvoDePermissao
  readonly alvo: string
  readonly detalhe: string
}

export type ResultadoDePermissao =
  | { readonly permitido: true }
  | { readonly permitido: false; readonly motivo: string }
