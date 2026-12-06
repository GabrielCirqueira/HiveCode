import { perfilDaUrlPublica, resolverUrlDaWeb } from '@executavel/comandos/urlPublicaDaWeb'
import {
  ArmazemDeCredenciaisEmArquivo,
  ClienteDeIngestaoHttp,
  carregarConfiguracaoDeUsuario,
  type EstadoDaSincronizacaoWeb,
  obterDiretorioPadraoDeJournals,
  RepositorioDeJournalEmArquivo,
  RepositorioDeOffsetEmArquivo,
  SincronizadorDeSessao,
  VERSAO_DO_HIVECODE,
} from '@hivecode/core'

const ids = new Set<string>()
let sincronizador: SincronizadorDeSessao | undefined
let temporizador: ReturnType<typeof setInterval> | undefined
let diretorioHomeAtual = ''
let modoOffline = false

export function definirModoOffline(ligado: boolean): void {
  modoOffline = ligado
}

function credencialAtual() {
  const cfg = carregarConfiguracaoDeUsuario(diretorioHomeAtual)
  const perfil = cfg.perfilWeb ?? perfilDaUrlPublica(resolverUrlDaWeb())
  const credencial = new ArmazemDeCredenciaisEmArquivo(diretorioHomeAtual).carregar(perfil)
  if (!credencial) {
    return undefined
  }
  return { urlServidor: credencial.urlServidor, credencial: credencial.credencial }
}

function garantir(diretorioHome: string): SincronizadorDeSessao {
  diretorioHomeAtual = diretorioHome
  if (sincronizador) {
    return sincronizador
  }
  const diretorio = obterDiretorioPadraoDeJournals(diretorioHome)
  sincronizador = new SincronizadorDeSessao({
    journal: new RepositorioDeJournalEmArquivo(diretorio),
    offsets: new RepositorioDeOffsetEmArquivo(diretorio),
    cliente: new ClienteDeIngestaoHttp(VERSAO_DO_HIVECODE),
    obterCredencial: credencialAtual,
    sincronizacaoLigada: () =>
      !modoOffline &&
      carregarConfiguracaoDeUsuario(diretorioHomeAtual).sincronizarSessoes !== false &&
      credencialAtual() !== undefined,
    agora: () => Date.now(),
  })
  temporizador = setInterval(() => {
    for (const id of ids) {
      void sincronizador?.tentar(id)
    }
  }, 2_000)
  return sincronizador
}

export function observarSessao(diretorioHome: string, idDaSessao: string): void {
  ids.add(idDaSessao)
  garantir(diretorioHome)
}

export function marcarSessaoPrivada(idDaSessao: string): void {
  sincronizador?.marcarPrivada(idDaSessao)
}

export function estadoDaWeb(): EstadoDaSincronizacaoWeb {
  return sincronizador?.estadoAtual() ?? 'desligada'
}

export async function descarregarSessoesObservadas(): Promise<void> {
  if (temporizador) {
    clearInterval(temporizador)
    temporizador = undefined
  }
  for (const id of ids) {
    await sincronizador?.encerrar(id)
  }
}
