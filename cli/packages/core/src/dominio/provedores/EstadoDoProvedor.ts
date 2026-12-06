import type { OrigemDeConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'

export type EstadoDoProvedor =
  | { readonly situacao: 'disponivel' }
  | { readonly situacao: 'em_espera'; readonly resetEmUtc: string; readonly motivo: string }
  | { readonly situacao: 'inoperante'; readonly motivo: string }
  | { readonly situacao: 'esgotado'; readonly motivo: string }

export type ResumoDeEstadoDoProvedor = {
  readonly provedorId: string
  readonly modelo: string
  readonly prioridade: number
  readonly ligado: boolean
  readonly estado: EstadoDoProvedor
  readonly origem?: OrigemDeConfiguracaoDeProvedor
  readonly qualidade?: number
  readonly limiteDeContexto?: number
  readonly limiteDeTokensPorRequisicao?: number
  readonly limiteDeTokensPorMinuto?: number
  readonly tokensUsadosNoMinuto?: number
}
