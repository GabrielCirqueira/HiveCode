export type TipoDeCota = 'minuto' | 'hora' | 'dia' | 'mes' | 'credito_unico'

export type PoliticaDePrivacidade = 'nao_treina' | 'pode_treinar'

type NivelDeQualidade = 1 | 2 | 3

export type OrigemDeConfiguracaoDeProvedor = 'web' | 'env' | 'arquivo'

export type ConfiguracaoDeProvedor = {
  readonly id: string
  readonly urlBase: string
  readonly modelo: string
  readonly variavelDaChave: string
  readonly prioridade: number
  readonly tipoDeCota: TipoDeCota
  readonly privacidade: PoliticaDePrivacidade
  readonly ligado: boolean
  readonly limiteDeContexto?: number
  readonly suportaFerramentas?: boolean
  readonly qualidade?: NivelDeQualidade
  readonly limiteDeTokensPorRequisicao?: number
  readonly limiteDeTokensPorMinuto?: number
  readonly origem?: OrigemDeConfiguracaoDeProvedor
}

export type ConfiguracaoDoHivecode = {
  readonly provedores: readonly ConfiguracaoDeProvedor[]
}
