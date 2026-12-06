import { executarConfig } from '@executavel/comandos/executarConfig'
import { executarLogin } from '@executavel/comandos/executarLogin'
import { executarLogout } from '@executavel/comandos/executarLogout'
import { executarReportar } from '@executavel/comandos/executarReportar'
import { executarSincronizar } from '@executavel/comandos/executarSincronizar'
import { executarStatus } from '@executavel/comandos/executarStatus'
import type { PerfilDeServidor } from '@hivecode/core'

export type DependenciasDeSubcomandoWeb = {
  readonly diretorioHome?: string
  readonly buscarHttp?: typeof fetch
  readonly lerLinha?: (prompt: string) => Promise<string | null>
}

type OpcoesBase = {
  readonly perfil?: PerfilDeServidor
  readonly diretorioHome?: string
  readonly buscarHttp?: typeof fetch
}

function lerFlag(argumentos: readonly string[], flag: string): string | undefined {
  const indice = argumentos.indexOf(flag)
  const valor = indice === -1 ? undefined : argumentos[indice + 1]
  return valor && !valor.startsWith('-') ? valor : undefined
}

function montarOpcoesBase(
  resto: readonly string[],
  dependencias: DependenciasDeSubcomandoWeb,
): OpcoesBase {
  const perfilRaw = lerFlag(resto, '--perfil')
  const perfil = perfilRaw === 'local' || perfilRaw === 'producao' ? perfilRaw : undefined
  return {
    ...(perfil !== undefined ? { perfil } : {}),
    ...(dependencias.diretorioHome !== undefined
      ? { diretorioHome: dependencias.diretorioHome }
      : {}),
    ...(dependencias.buscarHttp ? { buscarHttp: dependencias.buscarHttp } : {}),
  }
}

async function despacharLogin(resto: readonly string[], dependencias: DependenciasDeSubcomandoWeb) {
  const token = lerFlag(resto, '--token')
  const url = lerFlag(resto, '--url')
  const nome = lerFlag(resto, '--nome')
  return await executarLogin({
    ...montarOpcoesBase(resto, dependencias),
    ...(token !== undefined ? { token } : {}),
    ...(url !== undefined ? { url } : {}),
    ...(nome !== undefined ? { nome } : {}),
    ...(dependencias.lerLinha ? { lerLinha: dependencias.lerLinha } : {}),
  })
}

export async function despacharSubcomandoWeb(
  comando: string | undefined,
  resto: readonly string[],
  dependencias: DependenciasDeSubcomandoWeb,
): Promise<{ readonly codigoDeSaida: number; readonly saida: string } | undefined> {
  if (comando === 'login') {
    return await despacharLogin(resto, dependencias)
  }
  if (comando === 'logout') {
    return await executarLogout(montarOpcoesBase(resto, dependencias))
  }
  if (comando === 'status') {
    return await executarStatus(montarOpcoesBase(resto, dependencias))
  }
  if (comando === 'sincronizar') {
    return await executarSincronizar(montarOpcoesBase(resto, dependencias))
  }
  if (comando === 'config') {
    return executarConfig(resto, dependencias.diretorioHome)
  }
  if (comando === 'reportar') {
    return await executarReportar({
      argumentos: resto,
      ...(dependencias.diretorioHome !== undefined
        ? { diretorioHome: dependencias.diretorioHome }
        : {}),
      ...(dependencias.lerLinha ? { lerLinha: dependencias.lerLinha } : {}),
    })
  }
  return undefined
}
