import {
  ArmazemDeChavesSincronizadasEmArquivo,
  ArmazemDeCredenciaisEmArquivo,
  ClienteDoServidorHttp,
  carregarConfiguracaoDeUsuario,
  type PerfilDeServidor,
  RelogioDoSistema,
  type ResumoDeStatusDaConta,
  ServicoDeContaDoCli,
  VERSAO_DO_HIVECODE,
} from '@hivecode/core'

export type OpcoesDeStatus = {
  readonly perfil?: PerfilDeServidor
  readonly diretorioHome?: string
  readonly buscarHttp?: typeof fetch
}

function formatarResumoDeStatus(status: ResumoDeStatusDaConta): string {
  const linhas = [
    `Perfil web: ${status.perfil}`,
    `Estado: ${status.vinculado ? (status.online ? 'online e autenticado' : 'vinculado (offline)') : 'não vinculado'}`,
  ]
  if (status.urlServidor) linhas.push(`Servidor: ${status.urlServidor}`)
  if (status.email) linhas.push(`Conta: ${status.email}`)
  if (status.nomeDispositivo) linhas.push(`Dispositivo: ${status.nomeDispositivo}`)
  if (status.ultimaSincronizacaoEmUtc) {
    linhas.push(`Última sincronização: ${status.ultimaSincronizacaoEmUtc}`)
  }
  linhas.push(`Detalhe: ${status.mensagem}`)
  return linhas.join('\n')
}

export async function executarStatus(
  opcoes: OpcoesDeStatus = {},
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
  try {
    const status = await servico.consultarStatus(perfil)
    return { codigoDeSaida: status.revogado ? 1 : 0, saida: `${formatarResumoDeStatus(status)}\n` }
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Erro ao consultar status.'
    return { codigoDeSaida: 1, saida: `✗ ${mensagem}\n` }
  }
}
