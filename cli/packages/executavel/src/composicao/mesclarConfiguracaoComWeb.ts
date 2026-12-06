import { perfilDaUrlPublica, resolverUrlDaWeb } from '@executavel/comandos/urlPublicaDaWeb'
import { gravarPreferenciasDaWeb } from '@executavel/composicao/preferenciasDaWeb'
import {
  ArmazemDeChavesSincronizadasEmArquivo,
  ArmazemDeCredenciaisEmArquivo,
  avaliarPrazoOffline,
  ClienteDoServidorHttp,
  type ConfiguracaoDoHivecode,
  carregarConfiguracaoDeUsuario,
  DIAS_MAXIMO_OFFLINE_PADRAO,
  extrairMapaDeChavesSincronizadas,
  type LeitorDeChavesDeAmbiente,
  mesclarProvedoresComSincronizacao,
  type PerfilDeServidor,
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
  readonly aoAvisar?: (mensagem: string) => void
}

async function tentarSincronizarNaAbertura(
  perfil: PerfilDeServidor,
  opcoes: OpcoesDeMesclaWeb,
  armazemChaves: ArmazemDeChavesSincronizadasEmArquivo,
  relogio: RelogioDoSistema,
): Promise<boolean> {
  if (!opcoes.tentarSincronizarOnline) {
    return true
  }
  try {
    const cliente = new ClienteDoServidorHttp({
      versaoDoCli: VERSAO_DO_HIVECODE,
      timeoutMs: TIMEOUT_AUTO_SYNC_MS,
      ...(opcoes.buscarHttp ? { buscarHttp: opcoes.buscarHttp } : {}),
    })
    const sincronizador = new SincronizadorDeConfiguracao(
      new ArmazemDeCredenciaisEmArquivo(opcoes.diretorioHome),
      armazemChaves,
      cliente,
      relogio,
    )
    const resultado = await sincronizador.sincronizar(perfil)
    if (resultado.situacao === 'atualizada' && resultado.preferencias) {
      gravarPreferenciasDaWeb(opcoes.diretorioHome, resultado.preferencias)
    }
    if (resultado.situacao === 'revogado') {
      opcoes.aoAvisar?.(resultado.mensagem)
      return false
    }
    return true
  } catch {
    return true
  }
}

async function obterProvedoresDaWeb(
  opcoes: OpcoesDeMesclaWeb,
): Promise<readonly ProvedorSincronizadoDaWeb[]> {
  const cfg = carregarConfiguracaoDeUsuario(opcoes.diretorioHome)
  const perfil = cfg.perfilWeb ?? perfilDaUrlPublica(resolverUrlDaWeb())
  const relogio = new RelogioDoSistema()
  const armazemChaves = new ArmazemDeChavesSincronizadasEmArquivo(opcoes.diretorioHome)

  if (!(await tentarSincronizarNaAbertura(perfil, opcoes, armazemChaves, relogio))) {
    return []
  }

  try {
    const salvo = armazemChaves.carregar(perfil)
    if (!salvo) {
      return []
    }
    const prazo = avaliarPrazoOffline(
      salvo.sincronizadoEmUtc,
      relogio.agoraEmMilissegundos(),
      cfg.diasMaximoOffline ?? DIAS_MAXIMO_OFFLINE_PADRAO,
    )
    if (!prazo.dentroDoPrazo && prazo.aviso) {
      opcoes.aoAvisar?.(prazo.aviso)
      return []
    }
    return salvo.provedores
  } catch {
    return []
  }
}

export async function mesclarConfiguracaoComWeb(
  opcoes: OpcoesDeMesclaWeb,
): Promise<ConfiguracaoDoHivecode> {
  const daWeb = await obterProvedoresDaWeb(opcoes)
  if (daWeb.length > 0) {
    const mapa = extrairMapaDeChavesSincronizadas(daWeb, opcoes.configuracaoLocal.provedores)
    opcoes.leitorDeChaves.registrarChavesSincronizadas(mapa)
  }
  return {
    provedores: mesclarProvedoresComSincronizacao(opcoes.configuracaoLocal.provedores, daWeb, (v) =>
      opcoes.leitorDeChaves.possuiChaveEmEnv(v),
    ),
  }
}
