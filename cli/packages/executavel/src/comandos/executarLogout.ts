import {
  ArmazemDeChavesSincronizadasEmArquivo,
  ArmazemDeCredenciaisEmArquivo,
  ClienteDoServidorHttp,
  carregarConfiguracaoDeUsuario,
  type PerfilDeServidor,
  RelogioDoSistema,
  ServicoDeContaDoCli,
  VERSAO_DO_HIVECODE,
} from '@hivecode/core'

export type OpcoesDeLogout = {
  readonly perfil?: PerfilDeServidor
  readonly diretorioHome?: string
  readonly buscarHttp?: typeof fetch
}

export async function executarLogout(
  opcoes: OpcoesDeLogout = {},
): Promise<{ readonly codigoDeSaida: number; readonly saida: string }> {
  const perfil =
    opcoes.perfil ?? carregarConfiguracaoDeUsuario(opcoes.diretorioHome).perfilWeb ?? 'producao'
  const armazem = new ArmazemDeCredenciaisEmArquivo(opcoes.diretorioHome)
  const armazemChaves = new ArmazemDeChavesSincronizadasEmArquivo(opcoes.diretorioHome)
  const cliente = new ClienteDoServidorHttp({
    versaoDoCli: VERSAO_DO_HIVECODE,
    ...(opcoes.buscarHttp ? { buscarHttp: opcoes.buscarHttp } : {}),
  })
  const servico = new ServicoDeContaDoCli(armazem, cliente, new RelogioDoSistema(), armazemChaves)
  const resultado = await servico.desvincular(perfil)
  const notaServidor = resultado.avisouServidor
    ? 'Dispositivo revogado também no servidor.'
    : 'Credencial local removida (servidor offline ou já desconectado).'
  return {
    codigoDeSaida: 0,
    saida: `✓ Sessão web encerrada no perfil "${perfil}". ${notaServidor}\n`,
  }
}
