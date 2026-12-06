import type { RegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'

export type ResumoDeJournal = {
  readonly id: string
  readonly inicio?: string
  readonly projeto?: string
  readonly tamanhoBytes: number
}

export type ResultadoDoAcrescimo = 'gravado' | 'proximo_do_limite' | 'limite_atingido'

export interface RepositorioDeJournal {
  acrescentar(idDaSessao: string, registro: RegistroDeSessao): Promise<ResultadoDoAcrescimo>
  listar(): Promise<readonly ResumoDeJournal[]>
  lerLinhas(idDaSessao: string, aoLerLinha: (linha: string) => void): Promise<void>
}
