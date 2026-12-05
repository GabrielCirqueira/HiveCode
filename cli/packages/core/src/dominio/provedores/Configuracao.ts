export type TipoDeCota = 'minuto' | 'hora' | 'dia' | 'mes' | 'credito_unico'

export type PoliticaDePrivacidade = 'nao_treina' | 'pode_treinar'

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
}

export type ConfiguracaoDoHivecode = {
  readonly provedores: readonly ConfiguracaoDeProvedor[]
}
