import {
  ArmazemDeChavesSincronizadasEmArquivo,
  ArmazemDeCredenciaisEmArquivo,
  ClienteDoServidorHttp,
  type ConfiguracaoDoHivecode,
  carregarConfiguracaoDeUsuario,
  extrairMapaDeChavesSincronizadas,
  type LeitorDeChavesDeAmbiente,
  mesclarProvedoresComSincronizacao,
  type ProvedorSincronizadoDaWeb,
  RelogioDoSistema,
  SincronizadorDeConfiguracao,
  VERSAO_DO_HIVECODE,
} from '@hivecode/core'

const TIMEOUT_AUTO_SYNC_MS = 3_000

export type OpcoesDeMesclaWeb = {
  readonly diretorioHome: string
  readonly configuracaoLocal: ConfiguracaoDoHivecode
  readonly leitorDeChaves: LeitorDeChavesDeAmbiente
  readonly tentarSincronizarOnline: boolean
  readonly buscarHttp?: typeof fetch
}

async function obterProvedoresDaWeb(
  opcoes: OpcoesDeMesclaWeb,
): Promise<readonly ProvedorSincronizadoDaWeb[]> {
  const cfg = carregarConfiguracaoDeUsuario(opcoes.diretorioHome)
  const perfil = cfg.perfilWeb ?? 'producao'
  const armazemCredenciais = new ArmazemDeCredenciaisEmArquivo(opcoes.diretorioHome)
  const armazemChaves = new ArmazemDeChavesSincronizadasEmArquivo(opcoes.diretorioHome)

  if (opcoes.tentarSincronizarOnline) {
    try {
      const cliente = new ClienteDoServidorHttp({
        versaoDoCli: VERSAO_DO_HIVECODE,
        timeoutMs: TIMEOUT_AUTO_SYNC_MS,
        ...(opcoes.buscarHttp ? { buscarHttp: opcoes.buscarHttp } : {}),
      })
      const sincronizador = new SincronizadorDeConfiguracao(
        armazemCredenciais,
        armazemChaves,
        cliente,
        new RelogioDoSistema(),
      )
      await sincronizador.sincronizar(perfil)
    } catch {
      return []
    }
  }

  try {
    return armazemChaves.carregar(perfil)?.provedores ?? []
  } catch {
    return []
  }
}

export async function mesclarConfiguracaoComWeb(
  opcoes: OpcoesDeMesclaWeb,
): Promise<ConfiguracaoDoHivecode> {
  const daWeb = await obterProvedoresDaWeb(opcoes)
  if (daWeb.length === 0) {
    return {
      provedores: mesclarProvedoresComSincronizacao(opcoes.configuracaoLocal.provedores, [], (v) =>
        opcoes.leitorDeChaves.possuiChaveEmEnv(v),
      ),
    }
  }

  const mapaDeChaves = extrairMapaDeChavesSincronizadas(daWeb, opcoes.configuracaoLocal.provedores)
  opcoes.leitorDeChaves.registrarChavesSincronizadas(mapaDeChaves)

  return {
    provedores: mesclarProvedoresComSincronizacao(opcoes.configuracaoLocal.provedores, daWeb, (v) =>
      opcoes.leitorDeChaves.possuiChaveEmEnv(v),
    ),
  }
}
