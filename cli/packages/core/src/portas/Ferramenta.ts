import type { ZodType } from 'zod'
import type { ContextoDeExecucao } from '../dominio/ContextoDeExecucao'
import type { ResultadoDaFerramenta } from '../dominio/ResultadoDaFerramenta'

export interface Ferramenta<Argumentos = unknown> {
  readonly nome: string
  readonly descricao: string
  readonly esquema: ZodType<Argumentos>
  executar(argumentos: Argumentos, contexto: ContextoDeExecucao): Promise<ResultadoDaFerramenta>
}

