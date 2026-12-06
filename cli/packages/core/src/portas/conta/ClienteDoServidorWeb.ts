import type {
  PedidoDePareamento,
  RespostaDeDispositivoAtual,
  RespostaDeSaudeWeb,
  ResultadoDeConfiguracaoWeb,
  ResultadoDePareamento,
} from '@/dominio/conta/CredencialDeDispositivo'

export interface ClienteDoServidorWeb {
  consultarSaude(urlServidor: string): Promise<RespostaDeSaudeWeb>
  parear(urlServidor: string, pedido: PedidoDePareamento): Promise<ResultadoDePareamento>
  consultarDispositivoAtual(
    urlServidor: string,
    credencial: string,
  ): Promise<RespostaDeDispositivoAtual>
  revogarDispositivoAtual(urlServidor: string, credencial: string): Promise<void>
  baixarConfiguracao(
    urlServidor: string,
    credencial: string,
    etagAnterior?: string,
  ): Promise<ResultadoDeConfiguracaoWeb>
}
