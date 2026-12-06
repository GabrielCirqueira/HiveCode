import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  exportarSessaoParaMarkdown,
  obterCaminhoPadraoDoBancoDeSessoes,
  obterDiretorioPadraoDeJournals,
  RepositorioDeJournalEmArquivo,
  RepositorioDeSessaoSqlite,
  type ResumoDeSessao,
  resolverSessaoPorPrefixo,
} from '@hivecode/core'

type ResultadoDeSessoesCli = {
  readonly codigoDeSaida: number
  readonly saida: string
}

export type OpcoesDoComandoSessoes = {
  readonly argumentos: readonly string[]
  readonly diretorioDoProjeto: string
  readonly diretorioHome?: string
}

function formatarLinhaDeSessao(item: ResumoDeSessao): string {
  const idCurto = item.id.slice(0, 14)
  const dir = item.diretorio ?? '-'
  const tokens = item.totalDeTokens ?? 0
  const data = item.atualizadaEmUtc.slice(0, 16).replace('T', ' ')
  return `${idCurto.padEnd(15)} ${item.titulo.slice(0, 32).padEnd(33)} ${String(item.quantidadeDeMensagens).padStart(3)} msgs ${String(tokens).padStart(6)} tok  ${data}  ${dir}`
}

async function blocoDeJournal(diretorioHome: string | undefined): Promise<string> {
  const journals = await new RepositorioDeJournalEmArquivo(
    obterDiretorioPadraoDeJournals(diretorioHome),
  ).listar()
  if (journals.length === 0) {
    return ''
  }
  const linhas = journals.map(
    (item) => `${item.id}  ${item.inicio ?? '-'}  ${item.projeto ?? '-'}  ${item.tamanhoBytes} B`,
  )
  return `\nJournal:\n${linhas.join('\n')}\n`
}

async function executarListar(
  repo: RepositorioDeSessaoSqlite,
  argumentos: readonly string[],
  diretorioDoProjeto: string,
  diretorioHome: string | undefined,
): Promise<ResultadoDeSessoesCli> {
  const todas = argumentos.includes('--todas')
  const emJson = argumentos.includes('--json')
  const lista = await repo.listar()
  const dirNormalizado = resolve(diretorioDoProjeto)
  const filtradas = todas
    ? lista
    : lista.filter((item) => !item.diretorio || resolve(item.diretorio) === dirNormalizado)
  if (emJson) {
    return { codigoDeSaida: 0, saida: `${JSON.stringify(filtradas, null, 2)}\n` }
  }
  const blocoJournal = await blocoDeJournal(diretorioHome)
  if (filtradas.length === 0 && blocoJournal.length === 0) {
    return {
      codigoDeSaida: 0,
      saida:
        'Nenhuma sessão encontrada. Use "hivecode sessoes --todas" para ver todos os diretórios.\n',
    }
  }
  if (filtradas.length === 0) {
    return { codigoDeSaida: 0, saida: blocoJournal }
  }
  return {
    codigoDeSaida: 0,
    saida: `${filtradas.map(formatarLinhaDeSessao).join('\n')}\n${blocoJournal}`,
  }
}

async function executarApagar(
  repo: RepositorioDeSessaoSqlite,
  termo: string | undefined,
): Promise<ResultadoDeSessoesCli> {
  if (!termo) {
    return { codigoDeSaida: 1, saida: 'Uso: hivecode sessoes apagar <id>\n' }
  }
  const resolucao = resolverSessaoPorPrefixo(await repo.listar(), termo)
  if (resolucao.tipo === 'nao_encontrada') {
    return { codigoDeSaida: 1, saida: `Sessão "${termo}" não encontrada.\n` }
  }
  if (resolucao.tipo === 'ambigua') {
    const ids = resolucao.candidatas.map((c) => c.id).join(', ')
    return { codigoDeSaida: 1, saida: `Prefixo "${termo}" ambíguo: ${ids}\n` }
  }
  await repo.remover(resolucao.resumo.id)
  return { codigoDeSaida: 0, saida: `Sessão "${resolucao.resumo.id}" removida.\n` }
}

async function executarExportar(
  repo: RepositorioDeSessaoSqlite,
  termo: string | undefined,
  arquivoDestino: string | undefined,
): Promise<ResultadoDeSessoesCli> {
  if (!termo) {
    return { codigoDeSaida: 1, saida: 'Uso: hivecode sessoes exportar <id> [arquivo.md]\n' }
  }
  const resolucao = resolverSessaoPorPrefixo(await repo.listar(), termo)
  if (resolucao.tipo !== 'encontrada') {
    return { codigoDeSaida: 1, saida: `Sessão "${termo}" não encontrada ou ambígua.\n` }
  }
  const sessao = await repo.buscarPorId(resolucao.resumo.id)
  if (!sessao) {
    return { codigoDeSaida: 1, saida: `Sessão "${termo}" não encontrada.\n` }
  }
  const markdown = exportarSessaoParaMarkdown(sessao)
  if (arquivoDestino) {
    writeFileSync(arquivoDestino, markdown, 'utf8')
    return { codigoDeSaida: 0, saida: `Sessão exportada para ${arquivoDestino}\n` }
  }
  return { codigoDeSaida: 0, saida: markdown }
}

export async function executarComandoSessoes(
  opcoes: OpcoesDoComandoSessoes,
): Promise<ResultadoDeSessoesCli> {
  const repo = new RepositorioDeSessaoSqlite(
    obterCaminhoPadraoDoBancoDeSessoes(opcoes.diretorioHome),
  )
  try {
    const subcomando = opcoes.argumentos[0]
    if (subcomando === 'apagar') {
      return await executarApagar(repo, opcoes.argumentos[1])
    }
    if (subcomando === 'exportar') {
      return await executarExportar(repo, opcoes.argumentos[1], opcoes.argumentos[2])
    }
    return await executarListar(
      repo,
      opcoes.argumentos,
      opcoes.diretorioDoProjeto,
      opcoes.diretorioHome,
    )
  } finally {
    repo.fechar()
  }
}
