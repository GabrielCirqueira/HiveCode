import type {
  OpcoesDeExecucaoDeComando,
  ResultadoDeComando,
} from '../../dominio/ferramentas/ContextoDeExecucao'
import type { ExecutorDeComandos } from '../../portas/sistema/ExecutorDeComandos'

const RESULTADO_PADRAO: ResultadoDeComando = {
  codigoDeSaida: 0,
  saidaPadrao: '',
  saidaDeErro: '',
  foiTruncado: false,
  expirouTempoLimite: false,
}

export class ExecutorDeComandosFalso implements ExecutorDeComandos {
  readonly comandosExecutados: OpcoesDeExecucaoDeComando[] = []
  private readonly resultados: ResultadoDeComando[] = []

  responderCom(resultado: ResultadoDeComando): this {
    this.resultados.push(resultado)
    return this
  }

  async executar(opcoes: OpcoesDeExecucaoDeComando): Promise<ResultadoDeComando> {
    this.comandosExecutados.push(opcoes)
    return this.resultados.shift() ?? RESULTADO_PADRAO
  }
}
