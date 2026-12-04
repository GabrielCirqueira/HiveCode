import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export type OpcoesDeCaminhoDeProvedores = {
  readonly caminhoExplicito?: string
  readonly diretorioDoProjeto: string
  readonly diretorioHome?: string
}

export function resolverCaminhoDeProvedores(opcoes: OpcoesDeCaminhoDeProvedores): string {
  if (opcoes.caminhoExplicito) {
    return opcoes.caminhoExplicito
  }
  const noProjeto = join(opcoes.diretorioDoProjeto, 'providers.json')
  if (existsSync(noProjeto)) {
    return noProjeto
  }
  const home = opcoes.diretorioHome ?? homedir()
  const naConfigGlobal = join(home, '.config', 'hivecode', 'providers.json')
  if (existsSync(naConfigGlobal)) {
    return naConfigGlobal
  }
  return noProjeto
}
