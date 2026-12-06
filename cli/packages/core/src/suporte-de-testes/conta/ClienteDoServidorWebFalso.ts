import type {
  PedidoDePareamento,
  RespostaDeDispositivoAtual,
  RespostaDeSaudeWeb,
  ResultadoDeConfiguracaoWeb,
  ResultadoDePareamento,
} from '@/dominio/conta/CredencialDeDispositivo'
import type { ClienteDoServidorWeb } from '@/portas/conta/ClienteDoServidorWeb'

export type OpcoesDoClienteWebFalso = {
  readonly parear?: (url: string, pedido: PedidoDePareamento) => Promise<ResultadoDePareamento>
  readonly consultarDispositivoAtual?: (
    url: string,
    credencial: string,
  ) => Promise<RespostaDeDispositivoAtual>
  readonly revogarDispositivoAtual?: (url: string, credencial: string) => Promise<void>
  readonly consultarSaude?: (url: string) => Promise<RespostaDeSaudeWeb>
  readonly baixarConfiguracao?: (
    url: string,
    credencial: string,
    etagAnterior?: string,
  ) => Promise<ResultadoDeConfiguracaoWeb>
}

export class ClienteDoServidorWebFalso implements ClienteDoServidorWeb {
  private readonly opcoes: OpcoesDoClienteWebFalso

  constructor(opcoes: OpcoesDoClienteWebFalso = {}) {
    this.opcoes = opcoes
  }

  async consultarSaude(urlServidor: string): Promise<RespostaDeSaudeWeb> {
    if (this.opcoes.consultarSaude) {
      return await this.opcoes.consultarSaude(urlServidor)
    }
    return { versao: '5.0.0', ambiente: 'dev', apiVersao: '1.0' }
  }

  async parear(urlServidor: string, pedido: PedidoDePareamento): Promise<ResultadoDePareamento> {
    if (this.opcoes.parear) {
      return await this.opcoes.parear(urlServidor, pedido)
    }
    return {
      credencial: 'hvc_credencial_teste_1234567890123456',
      email: 'dev@hivecode.dev',
      dispositivoUuid: 'uuid-dispositivo-1',
      nomeDispositivo: pedido.nome,
    }
  }

  async consultarDispositivoAtual(
    urlServidor: string,
    credencial: string,
  ): Promise<RespostaDeDispositivoAtual> {
    if (this.opcoes.consultarDispositivoAtual) {
      return await this.opcoes.consultarDispositivoAtual(urlServidor, credencial)
    }
    return {
      dispositivoUuid: 'uuid-dispositivo-1',
      nomeDispositivo: 'Notebook Dev',
      sistema: 'linux',
      versaoDoCli: '0.2.3',
      email: 'dev@hivecode.dev',
      nomeConta: 'Gabriel',
    }
  }

  async revogarDispositivoAtual(urlServidor: string, credencial: string): Promise<void> {
    if (this.opcoes.revogarDispositivoAtual) {
      await this.opcoes.revogarDispositivoAtual(urlServidor, credencial)
    }
  }

  async baixarConfiguracao(
    urlServidor: string,
    credencial: string,
    etagAnterior?: string,
  ): Promise<ResultadoDeConfiguracaoWeb> {
    if (this.opcoes.baixarConfiguracao) {
      return await this.opcoes.baixarConfiguracao(urlServidor, credencial, etagAnterior)
    }
    return { tipo: 'atualizada', versao: 'v1', etag: '"v1"', provedores: [] }
  }
}
