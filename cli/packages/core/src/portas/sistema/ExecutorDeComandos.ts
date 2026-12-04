import type {
  OpcoesDeExecucaoDeComando,
  ResultadoDeComando,
} from '../../dominio/ferramentas/ContextoDeExecucao'

export interface ExecutorDeComandos {
  executar(opcoes: OpcoesDeExecucaoDeComando): Promise<ResultadoDeComando>
}
