import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import {
  carregarConfiguracaoDeUsuario,
  type PerfilDeServidor,
  resolverUrlPadraoDoPerfil,
} from '@hivecode/core'

const HOSTS_LOCAIS = new Set(['localhost', '127.0.0.1', '[::1]', '::1'])

function valorDaChave(linha: string, chave: string): string | undefined {
  const limpa = linha.trim()
  const prefixo = `${chave}=`
  if (!limpa.startsWith(prefixo)) {
    return undefined
  }
  return limpa
    .slice(prefixo.length)
    .trim()
    .replace(/^['"]|['"]$/g, '')
}

function lerUrlPublicaDoArquivo(caminho: string): string | undefined {
  if (!existsSync(caminho)) {
    return undefined
  }
  for (const linha of readFileSync(caminho, 'utf8').split('\n')) {
    const valor = valorDaChave(linha, 'HIVECODE_URL_PUBLICA')
    if (valor) {
      return valor
    }
  }
  return undefined
}

function urlPublicaNoDisco(): string | undefined {
  let diretorio = process.cwd()
  for (let nivel = 0; nivel < 6; nivel += 1) {
    const achada = lerUrlPublicaDoArquivo(join(diretorio, '.env'))
    if (achada) {
      return achada
    }
    const pai = dirname(diretorio)
    if (pai === diretorio) {
      return undefined
    }
    diretorio = pai
  }
  return undefined
}

export function resolverUrlDaWeb(): string {
  const ambiente = process.env.HIVECODE_URL_PUBLICA?.trim() || process.env.HIVECODE_URL?.trim()
  return resolverUrlPadraoDoPerfil(ambiente || urlPublicaNoDisco())
}

export function perfilDaUrlPublica(url: string): PerfilDeServidor {
  try {
    return HOSTS_LOCAIS.has(new URL(url).hostname) ? 'local' : 'producao'
  } catch {
    return 'local'
  }
}

export function perfilWebEfetivo(diretorioHome?: string): PerfilDeServidor {
  return (
    carregarConfiguracaoDeUsuario(diretorioHome).perfilWeb ?? perfilDaUrlPublica(resolverUrlDaWeb())
  )
}
