import { executarDoctor } from '@executavel/comandos/executarDoctor'
import {
  executarModoInterativo,
  type OpcoesDoModoInterativo,
} from '@executavel/comandos/executarModoInterativo'
import { executarModoRun, type OpcoesDoModoRun } from '@executavel/comandos/executarModoRun'
import type { OpcoesDeMontagem } from '@executavel/composicao/montarAplicacao'
import {
  lerUltimoLog,
  localizarUltimoLog,
  obterDiretorioPadraoDeLogs,
  VERSAO_DO_HIVECODE,
} from '@hivecode/core'

export type DependenciasDoCli = {
  readonly diretorioDeLogs?: string
  readonly diretorioDoProjeto?: string
  readonly diretorioHome?: string
  readonly caminhoProviders?: string
  readonly abrirArquivo?: (caminho: string) => void
  readonly buscarHttp?: typeof fetch
  readonly criarAplicacao?: OpcoesDoModoRun['criarAplicacao']
  readonly lerLinha?: OpcoesDoModoInterativo['lerLinha']
  readonly escreverSaida?: (texto: string) => void
}

export type ResultadoDoCli = {
  readonly codigoDeSaida: number
  readonly saida: string
}

const TEXTO_DE_AJUDA = [
  `Hivecode ${VERSAO_DO_HIVECODE}`,
  '',
  'Uso:',
  '  hivecode                     Inicia o modo interativo',
  '  hivecode run "pedido"        Executa um único pedido sem interface',
  '  hivecode doctor [--offline|--ferramentas|--atualizar [--aplicar]|--provedor ID]',
  '  hivecode logs [--abrir]      Exibe ou abre o último arquivo de log',
  '  hivecode --version           Exibe a versão atual',
].join('\n')

function abrirComAplicativoDoSistema(caminho: string): void {
  const comando =
    process.platform === 'darwin'
      ? ['open', caminho]
      : process.platform === 'win32'
        ? ['cmd', '/c', 'start', '', caminho]
        : ['xdg-open', caminho]
  Bun.spawn(comando, { stdout: 'ignore', stderr: 'ignore' })
}

function extrairOpcoesDeMontagem(dependencias: DependenciasDoCli): OpcoesDeMontagem {
  return {
    ...(dependencias.diretorioDoProjeto !== undefined
      ? { diretorioDoProjeto: dependencias.diretorioDoProjeto }
      : {}),
    ...(dependencias.diretorioHome !== undefined
      ? { diretorioHome: dependencias.diretorioHome }
      : {}),
    ...(dependencias.caminhoProviders !== undefined
      ? { caminhoProviders: dependencias.caminhoProviders }
      : {}),
  }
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
  return { codigoDeSaida: 0, saida: `Último log: ${caminho}\n${leitura?.conteudo ?? ''}\n` }
}

function extrairValorDeFlag(argumentos: readonly string[], flag: string): string | undefined {
  const indice = argumentos.indexOf(flag)
  if (indice === -1) {
    return undefined
  }
  const valor = argumentos[indice + 1]
  return valor && !valor.startsWith('-') ? valor : undefined
}

async function executarSubcomandoDoctor(
  argumentos: readonly string[],
  dependencias: DependenciasDoCli,
): Promise<ResultadoDoCli> {
  const provedorFiltro = extrairValorDeFlag(argumentos, '--provedor')
  return await executarDoctor({
    ...extrairOpcoesDeMontagem(dependencias),
    offline: argumentos.includes('--offline'),
    ferramentas: argumentos.includes('--ferramentas'),
    atualizar: argumentos.includes('--atualizar'),
    aplicar: argumentos.includes('--aplicar'),
    ...(provedorFiltro !== undefined ? { provedorFiltro } : {}),
    ...(dependencias.buscarHttp ? { buscarHttp: dependencias.buscarHttp } : {}),
  })
}

async function executarSubcomandoRun(
  argumentos: readonly string[],
  dependencias: DependenciasDoCli,
): Promise<ResultadoDoCli> {
  const pedido = argumentos.filter((item) => item !== '--auto').join(' ')
  return await executarModoRun({
    pedido,
    montagem: extrairOpcoesDeMontagem(dependencias),
    ...(dependencias.criarAplicacao ? { criarAplicacao: dependencias.criarAplicacao } : {}),
    ...(dependencias.escreverSaida ? { escreverSaida: dependencias.escreverSaida } : {}),
  })
}

export async function executarComandoCli(
  argumentos: readonly string[],
  dependencias: DependenciasDoCli = {},
): Promise<ResultadoDoCli> {
  const comando = argumentos[0]
  if (comando === '--version' || comando === '-v') {
    return { codigoDeSaida: 0, saida: `hivecode ${VERSAO_DO_HIVECODE}\n` }
  }
  if (comando === '--help' || comando === '-h') {
    return { codigoDeSaida: 0, saida: `${TEXTO_DE_AJUDA}\n` }
  }
  if (comando === 'logs') {
    return executarComandoLogs(argumentos.slice(1), dependencias)
  }
  if (comando === 'doctor') {
    return await executarSubcomandoDoctor(argumentos.slice(1), dependencias)
  }
  if (comando === 'run') {
    return await executarSubcomandoRun(argumentos.slice(1), dependencias)
  }
  const codigoDeSaida = await executarModoInterativo({
    montagem: extrairOpcoesDeMontagem(dependencias),
    ...(dependencias.criarAplicacao ? { criarAplicacao: dependencias.criarAplicacao } : {}),
    ...(dependencias.lerLinha ? { lerLinha: dependencias.lerLinha } : {}),
    ...(dependencias.escreverSaida ? { escreverSaida: dependencias.escreverSaida } : {}),
  })
  return { codigoDeSaida, saida: '' }
}
