export type MomentoDeVerificacao = 'apos_editar' | 'nunca'

export type ConfiguracaoDeVerificacao = {
  readonly comandos: readonly string[]
  readonly quando: MomentoDeVerificacao
  readonly tempoLimiteMs: number
  readonly rodadasDeCorrecao: number
}

export type ConfiguracaoDeAmbienteDeProjeto = {
  readonly permitir: readonly string[]
}

export type ConfiguracaoDeProjeto = {
  readonly verificacao?: ConfiguracaoDeVerificacao
  readonly ambiente?: ConfiguracaoDeAmbienteDeProjeto
  readonly limiteDePassos?: number
}
