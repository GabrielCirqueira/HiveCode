import type { OpcoesDeExecucaoDeComando, ResultadoDeComando } from '../dominio/ContextoDeExecucao'

export interface ExecutorDeComandos {
  executar(opcoes: OpcoesDeExecucaoDeComando): Promise<ResultadoDeComando>
}

