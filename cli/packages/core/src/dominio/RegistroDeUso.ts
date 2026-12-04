export type ResultadoDoUso = 'ok' | 'limite' | 'chave_invalida' | 'erro'

export type RegistroDeUso = {
  readonly provedorId: string
  readonly modelo: string
  readonly resultado: ResultadoDoUso
  readonly tokensDeEntrada?: number
  readonly tokensDeSaida?: number
  readonly ocorridoEmUtc: string
  readonly resetEmUtc?: string
}

