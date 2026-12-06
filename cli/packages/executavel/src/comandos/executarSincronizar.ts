import type { ResultadoDeComandoSimples } from '@executavel/comandos/executarLogin'
import { perfilDaUrlPublica, resolverUrlDaWeb } from '@executavel/comandos/urlPublicaDaWeb'
import {
  ArmazemDeChavesSincronizadasEmArquivo,
  ArmazemDeCredenciaisEmArquivo,
  ClienteDoServidorHttp,
  carregarConfiguracaoDeUsuario,
  type PerfilDeServidor,
  RelogioDoSistema,
  type ResultadoDaSincronizacao,
  SincronizadorDeConfiguracao,
  VERSAO_DO_HIVECODE,
} from '@hivecode/core'

export type OpcoesDeSincronizacao = {
  readonly perfil?: PerfilDeServidor
  readonly diretorioHome?: string
  readonly buscarHttp?: typeof fetch
  readonly timeoutMs?: number
}

function formatarResultado(
  perfil: PerfilDeServidor,
  resultado: ResultadoDaSincronizacao,
): ResultadoDeComandoSimples {
  switch (resultado.situacao) {
    case 'sem_conta':
      return {
        codigoDeSaida: 1,
        saida: `Nenhuma conta vinculada no perfil "${perfil}". Execute "hivecode login" primeiro.\n`,
      }
    case 'atualizada':
      return {
        codigoDeSaida: 0,
        saida: `✓ Sincronizado (versão ${resultado.versao}): ${resultado.quantidadeDeProvedores} provedor(es) atualizados para o perfil "${perfil}".\n`,
      }
    case 'sem_mudanca':
      return {
        codigoDeSaida: 0,
        saida: `✓ Nenhuma alteração na web (${resultado.quantidadeDeProvedores} provedor(es) ativos no perfil "${perfil}").\n`,
      }
    case 'revogado':
      return {
        codigoDeSaida: 1,
        saida: `✗ ${resultado.mensagem}\n`,
      }
    case 'offline':
      return {
        codigoDeSaida: 1,
        saida: resultado.configuracaoAnterior
          ? `⚠ Servidor indisponível (${resultado.mensagem}). Mantendo última configuração sincronizada (${resultado.configuracaoAnterior.provedores.length} provedor(es)).\n`
          : `✗ Servidor indisponível (${resultado.mensagem}).\n`,
      }
  }
}

export async function executarSincronizar(
  opcoes: OpcoesDeSincronizacao = {},
): Promise<ResultadoDeComandoSimples> {
  const cfg = carregarConfiguracaoDeUsuario(opcoes.diretorioHome)
  const perfil = opcoes.perfil ?? cfg.perfilWeb ?? perfilDaUrlPublica(resolverUrlDaWeb())
  const sincronizador = new SincronizadorDeConfiguracao(
    new ArmazemDeCredenciaisEmArquivo(opcoes.diretorioHome),
    new ArmazemDeChavesSincronizadasEmArquivo(opcoes.diretorioHome),
    new ClienteDoServidorHttp({
      versaoDoCli: VERSAO_DO_HIVECODE,
      ...(opcoes.timeoutMs !== undefined ? { timeoutMs: opcoes.timeoutMs } : {}),
      ...(opcoes.buscarHttp ? { buscarHttp: opcoes.buscarHttp } : {}),
    }),
    new RelogioDoSistema(),
  )
  const aviso =
    perfil === 'producao'
      ? ''
      : 'Aviso: perfil local. Esta sincronização não vai para a produção.\n'
  try {
    const resultado = formatarResultado(perfil, await sincronizador.sincronizar(perfil))
    return { ...resultado, saida: `${aviso}${resultado.saida}` }
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Falha ao sincronizar.'
    return { codigoDeSaida: 1, saida: `✗ ${mensagem}\n` }
  }
}
