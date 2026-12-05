export type ResultadoDoUso = 'ok' | 'limite' | 'chave_invalida' | 'erro'

export type RegistroDeUso = {
  readonly provedorId: string
  readonly modelo: string
  readonly resultado: ResultadoDoUso
  readonly statusHttp?: number
  readonly tokensDeEntrada?: number
  readonly tokensDeSaida?: number
  readonly ocorridoEmUtc: string
  readonly resetEmUtc?: string
}

export type ResumoDeUsoPorProvedor = {
  readonly provedorId: string
  readonly totalDeRequisicoes: number
  readonly sucesso: number
  readonly limite: number
  readonly chaveInvalida: number
  readonly erro: number
  readonly tokensDeEntrada: number
  readonly tokensDeSaida: number
  readonly ultimoResetEmUtc?: string
}
