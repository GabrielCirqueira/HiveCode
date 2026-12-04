export type DecisaoDeAprovacao = 'permitir_uma_vez' | 'permitir_sempre' | 'negar'

export type PedidoDeAprovacao = {
  readonly acao: string
  readonly alvo: string
  readonly detalhe: string
}
