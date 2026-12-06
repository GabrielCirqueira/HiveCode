import { analisarArgumentosDeRetomada } from '@executavel/comandos/analisarArgumentosDeRetomada'
import { despacharSubcomandoWeb } from '@executavel/comandos/despacharSubcomandoWeb'
import { executarAtualizar } from '@executavel/comandos/executarAtualizar'
import { executarComandoSessoes } from '@executavel/comandos/executarComandoSessoes'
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
  '  hivecode --continuar | -c    Retoma a sessão mais recente do diretório atual',
  '  hivecode --retomar <id> | -r Retoma uma sessão pelo ID ou prefixo único',
  '  hivecode sessoes [--todas] [--json]',
  '  hivecode sessoes apagar <id>',
  '  hivecode sessoes exportar <id> [arquivo.md]',
  '  hivecode run "pedido"        Executa um único pedido sem interface',
  '  hivecode login [--token T] [--url U] [--perfil local|producao] [--nome N]',
  '  hivecode logout [--perfil local|producao]',
  '  hivecode status [--perfil local|producao]',
  '  hivecode sincronizar [--perfil local|producao]',
  '  hivecode config sincronizarSessoes on|off',
  '  hivecode doctor [--web|--offline|--ferramentas|--atualizar [--aplicar]|--provedor ID]',
  '  hivecode atualizar [--verificar]',
  '  hivecode logs [--abrir]      Exibe ou abre o último arquivo de log',
  '  hivecode --version           Exibe a versão atual',
].join('\n')

function abrirComAplicativoDoSistema(caminho: string): void {
  const cmd =
    process.platform === 'darwin'
      ? ['open', caminho]
      : process.platform === 'win32'
        ? ['cmd', '/c', 'start', '', caminho]
        : ['xdg-open', caminho]
  Bun.spawn(cmd, { stdout: 'ignore', stderr: 'ignore' })
}

function extrairOpcoesDeMontagem(dep: DependenciasDoCli): OpcoesDeMontagem {
  return {
    ...(dep.diretorioDoProjeto !== undefined ? { diretorioDoProjeto: dep.diretorioDoProjeto } : {}),
    ...(dep.diretorioHome !== undefined ? { diretorioHome: dep.diretorioHome } : {}),
    ...(dep.caminhoProviders !== undefined ? { caminhoProviders: dep.caminhoProviders } : {}),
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
  const perfilRaw = extrairValorDeFlag(argumentos, '--perfil')
  const perfil = perfilRaw === 'local' || perfilRaw === 'producao' ? perfilRaw : undefined
  return await executarDoctor({
    ...extrairOpcoesDeMontagem(dependencias),
    web: argumentos.includes('--web'),
    offline: argumentos.includes('--offline'),
    ferramentas: argumentos.includes('--ferramentas'),
    atualizar: argumentos.includes('--atualizar'),
    aplicar: argumentos.includes('--aplicar'),
    ...(perfil !== undefined ? { perfil } : {}),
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

async function executarSubcomandoWeb(
  comando: string | undefined,
  resto: readonly string[],
  dependencias: DependenciasDoCli,
): Promise<ResultadoDoCli | undefined> {
  return await despacharSubcomandoWeb(comando, resto, {
    ...(dependencias.diretorioHome !== undefined
      ? { diretorioHome: dependencias.diretorioHome }
      : {}),
    ...(dependencias.buscarHttp ? { buscarHttp: dependencias.buscarHttp } : {}),
    ...(dependencias.lerLinha ? { lerLinha: dependencias.lerLinha } : {}),
  })
}

async function despacharSubcomando(
  comando: string | undefined,
  resto: readonly string[],
  dependencias: DependenciasDoCli,
): Promise<ResultadoDoCli | undefined> {
  switch (comando) {
    case '--version':
    case '-v':
      return { codigoDeSaida: 0, saida: `hivecode ${VERSAO_DO_HIVECODE}\n` }
    case '--help':
    case '-h':
      return { codigoDeSaida: 0, saida: `${TEXTO_DE_AJUDA}\n` }
    case 'logs':
      return executarComandoLogs(resto, dependencias)
    case 'doctor':
      return await executarSubcomandoDoctor(resto, dependencias)
    case 'atualizar':
      return await executarAtualizar({
        apenasVerificar: resto.includes('--verificar'),
        ...(dependencias.buscarHttp ? { buscarHttp: dependencias.buscarHttp } : {}),
      })
    case 'run':
      return await executarSubcomandoRun(resto, dependencias)
    case 'sessoes':
      return await executarComandoSessoes({
        argumentos: resto,
        diretorioDoProjeto: dependencias.diretorioDoProjeto ?? process.cwd(),
        ...(dependencias.diretorioHome !== undefined
          ? { diretorioHome: dependencias.diretorioHome }
          : {}),
      })
    default:
      return await executarSubcomandoWeb(comando, resto, dependencias)
  }
}

export async function executarComandoCli(
  argumentos: readonly string[],
  dependencias: DependenciasDoCli = {},
): Promise<ResultadoDoCli> {
  const resultadoDireto = await despacharSubcomando(
    argumentos[0],
    argumentos.slice(1),
    dependencias,
  )
  if (resultadoDireto) {
    return resultadoDireto
  }
  const codigoDeSaida = await executarModoInterativo({
    montagem: extrairOpcoesDeMontagem(dependencias),
    retomada: analisarArgumentosDeRetomada(argumentos),
    ...(dependencias.criarAplicacao ? { criarAplicacao: dependencias.criarAplicacao } : {}),
    ...(dependencias.lerLinha ? { lerLinha: dependencias.lerLinha } : {}),
    ...(dependencias.escreverSaida ? { escreverSaida: dependencias.escreverSaida } : {}),
  })
  return { codigoDeSaida, saida: '' }
}
