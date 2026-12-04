import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { ocultarSegredos } from '../../../dominio/seguranca/ocultarSegredos'

const LIMITE_PADRAO_DE_LINHAS = 200

export type ResultadoDeLeituraDeLog = {
  readonly caminho: string
  readonly conteudo: string
}

export function obterDiretorioPadraoDeLogs(diretorioHome?: string): string {
  const base = diretorioHome ?? homedir()
  return join(base, '.local', 'share', 'hivecode', 'logs')
}

export function localizarUltimoLog(diretorioDeLogs: string): string | undefined {
  if (!existsSync(diretorioDeLogs)) {
    return undefined
  }
  const candidatos = readdirSync(diretorioDeLogs)
    .filter((nome) => nome.endsWith('.log'))
    .map((nome) => {
      const caminho = join(diretorioDeLogs, nome)
      const estatistica = statSync(caminho)
      return { nome, caminho, modificadoEmMs: estatistica.mtimeMs }
    })
    .sort((a, b) => {
      if (b.modificadoEmMs !== a.modificadoEmMs) {
        return b.modificadoEmMs - a.modificadoEmMs
      }
      if (a.nome === 'hivecode.log') {
        return -1
      }
      if (b.nome === 'hivecode.log') {
        return 1
      }
      return a.nome.localeCompare(b.nome)
    })
  return candidatos[0]?.caminho
}

export function lerUltimoLog(
  diretorioDeLogs: string,
  limiteDeLinhas = LIMITE_PADRAO_DE_LINHAS,
): ResultadoDeLeituraDeLog | undefined {
  const caminho = localizarUltimoLog(diretorioDeLogs)
  if (!caminho) {
    return undefined
  }
  const bruto = readFileSync(caminho, 'utf8')
  const linhas = bruto.split(/\r?\n/).filter((linha) => linha.length > 0)
  const trecho = linhas.slice(-limiteDeLinhas).join('\n')
  return {
    caminho,
    conteudo: ocultarSegredos(trecho, []),
  }
}
