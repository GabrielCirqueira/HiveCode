export type ContextoDeExecucao = {
  readonly raizDoProjeto: string
  readonly sinalDeCancelamento?: AbortSignal
}

export type OpcoesDeExecucaoDeComando = {
  readonly comando: string
  readonly diretorioDeTrabalho: string
  readonly tempoLimiteMs: number
  readonly limiteDeSaidaEmBytes: number
  readonly sinalDeCancelamento?: AbortSignal
  readonly ambiente?: Readonly<Record<string, string>>
}

export type ResultadoDeComando = {
  readonly codigoDeSaida: number
  readonly saidaPadrao: string
  readonly saidaDeErro: string
  readonly foiTruncado: boolean
  readonly expirouTempoLimite: boolean
}
