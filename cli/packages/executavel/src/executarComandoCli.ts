import {
  lerUltimoLog,
  localizarUltimoLog,
  obterDiretorioPadraoDeLogs,
  VERSAO_DO_HIVECODE,
} from '@hivecode/core'
import { obterTituloDaInterface } from '@hivecode/tui'

export type DependenciasDoCli = {
  readonly diretorioDeLogs?: string
  readonly abrirArquivo?: (caminho: string) => void
}

export type ResultadoDoCli = {
  readonly codigoDeSaida: number
  readonly saida: string
}

function abrirComAplicativoDoSistema(caminho: string): void {
  const comando =
    process.platform === 'darwin'
      ? ['open', caminho]
      : process.platform === 'win32'
        ? ['cmd', '/c', 'start', '', caminho]
        : ['xdg-open', caminho]
  Bun.spawn(comando, { stdout: 'ignore', stderr: 'ignore' })
}

function executarComandoLogs(
  argumentos: readonly string[],
  dependencias: DependenciasDoCli,
): ResultadoDoCli {
  const diretorioDeLogs = dependencias.diretorioDeLogs ?? obterDiretorioPadraoDeLogs()
  const caminho = localizarUltimoLog(diretorioDeLogs)
  if (!caminho) {
    return {
      codigoDeSaida: 1,
      saida: `Nenhum arquivo de log encontrado em "${diretorioDeLogs}".\n`,
    }
  }
  if (argumentos.includes('--caminho')) {
    return { codigoDeSaida: 0, saida: `${caminho}\n` }
  }
  if (argumentos.includes('--abrir')) {
    const abrir = dependencias.abrirArquivo ?? abrirComAplicativoDoSistema
    abrir(caminho)
    return { codigoDeSaida: 0, saida: `Abrindo último log: ${caminho}\n` }
  }
  const leitura = lerUltimoLog(diretorioDeLogs)
  const corpo = leitura?.conteudo ?? ''
  return { codigoDeSaida: 0, saida: `Último log: ${caminho}\n${corpo}\n` }
}

export function executarComandoCli(
  argumentos: readonly string[],
  dependencias: DependenciasDoCli = {},
): ResultadoDoCli {
  const comando = argumentos[0]
  if (comando === '--version' || comando === '-v') {
    return { codigoDeSaida: 0, saida: `hivecode ${VERSAO_DO_HIVECODE}\n` }
  }
  if (comando === 'logs') {
    return executarComandoLogs(argumentos.slice(1), dependencias)
  }
  return { codigoDeSaida: 0, saida: `${obterTituloDaInterface()}\n` }
}
