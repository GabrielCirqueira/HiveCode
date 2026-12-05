import { execSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  ClienteOpenAiCompativel,
  type ConfiguracaoDeProvedor,
  type DefinicaoDeFerramenta,
  FonteDeConfiguracaoEmArquivo,
  LeitorDeChavesDeAmbiente,
  LimiteDoProvedorAtingido,
  type Mensagem,
  ocultarSegredos,
  type RespostaDeConversa,
} from '../packages/core/src/index'

const LIMITE_DE_REQUISICOES = 10
const TEMPO_LIMITE_MS = 20_000
const FERRAMENTA_ECO: DefinicaoDeFerramenta = {
  nome: 'eco',
  descricao: 'Retorna o texto recebido para teste de chamadas de ferramenta.',
  parametrosJson: {
    type: 'object',
    properties: { texto: { type: 'string' } },
    required: ['texto'],
  },
}

type ResultadoLinha = {
  readonly id: string
  readonly modelo: string
  readonly chatOk: string
  readonly toolCalls: string
  readonly streaming: string
  readonly limite429: string
  readonly observacao: string
}

function obterCommitAtual(): string {
  try {
    return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim()
  } catch {
    return 'desconhecido'
  }
}

function criarFetchComOrcamento(contador: { total: number }): typeof fetch {
  return (async (input: string | URL | Request, init?: RequestInit) => {
    if (contador.total >= LIMITE_DE_REQUISICOES) {
      throw new Error(`Orçamento máximo de ${LIMITE_DE_REQUISICOES} requisições atingido.`)
    }
    contador.total += 1
    return await fetch(input, init)
  }) as unknown as typeof fetch
}

function montarLinhaDeErro(
  provedor: ConfiguracaoDeProvedor,
  erro: unknown,
  chave: string,
  recebeuTrecho: boolean,
): ResultadoLinha {
  const segredos = [chave]
  const limite429 =
    erro instanceof LimiteDoProvedorAtingido
      ? `429 (reset: ${erro.resetEmUtc ?? 'não informado'})`
      : 'não'
  const msg = erro instanceof Error ? erro.message : 'erro desconhecido'
  return {
    id: provedor.id,
    modelo: provedor.modelo,
    chatOk: 'não',
    toolCalls: 'não',
    streaming: recebeuTrecho ? 'sim' : 'não',
    limite429,
    observacao: ocultarSegredos(msg, segredos).slice(0, 90),
  }
}

async function concluirSegundaRodada(
  cliente: ClienteOpenAiCompativel,
  provedor: ConfiguracaoDeProvedor,
  mensagens1: readonly Mensagem[],
  r1: RespostaDeConversa,
): Promise<{ readonly texto: string; readonly trecho: boolean; readonly meta: boolean }> {
  let trecho = false
  const chamada = r1.chamadas.find((c) => c.nome === 'eco')
  if (!chamada) return { texto: '', trecho: false, meta: false }
  const r2 = await cliente.conversar({
    mensagens: [
      ...mensagens1,
      {
        papel: 'assistente',
        conteudo: r1.texto,
        chamadasDeFerramenta: r1.chamadas,
        provedorId: provedor.id,
      },
      { papel: 'ferramenta', chamadaId: chamada.id, conteudo: 'ok' },
    ],
    ferramentas: [FERRAMENTA_ECO],
    aoReceberTrecho: (t) => {
      if (t.length > 0) trecho = true
    },
  })
  return { texto: r2.texto, trecho, meta: Boolean(chamada.metadadosDoProvedor) }
}

async function testarProvedor(
  provedor: ConfiguracaoDeProvedor,
  chave: string,
  buscarHttp: typeof fetch,
): Promise<ResultadoLinha> {
  const cliente = new ClienteOpenAiCompativel({
    id: provedor.id,
    urlBase: provedor.urlBase,
    modelo: provedor.modelo,
    chaveDeApi: chave,
    buscarHttp,
    tempoLimiteMs: TEMPO_LIMITE_MS,
  })
  let trecho = false
  const inicio = performance.now()
  try {
    const mensagens1: readonly Mensagem[] = [
      { papel: 'usuario', conteudo: "Chame a ferramenta eco com texto 'ok'." },
    ]
    const r1 = await cliente.conversar({
      mensagens: mensagens1,
      ferramentas: [FERRAMENTA_ECO],
      aoReceberTrecho: (t) => {
        if (t.length > 0) trecho = true
      },
    })
    const temEco = r1.chamadas.some((c) => c.nome === 'eco')
    const r2 = temEco ? await concluirSegundaRodada(cliente, provedor, mensagens1, r1) : undefined
    const ms = Math.round(performance.now() - inicio)
    const textoFinal = r2 ? r2.texto : r1.texto
    const sufixo = r2?.meta ? ' · metadados preservados' : ''
    return {
      id: provedor.id,
      modelo: provedor.modelo,
      chatOk: textoFinal.trim().length > 0 ? 'sim' : 'parcial',
      toolCalls: temEco ? 'sim (2 rodadas)' : 'não',
      streaming: trecho || r2?.trecho ? 'sim' : 'não',
      limite429: 'não',
      observacao: `${ms}ms${sufixo}`,
    }
  } catch (erro) {
    return montarLinhaDeErro(provedor, erro, chave, trecho)
  }
}

function imprimirRelatorio(linhas: readonly ResultadoLinha[], requisicoes: number): void {
  const data = new Date().toISOString().slice(0, 10)
  process.stdout.write(`# Fumaça real — ${data} (commit ${obterCommitAtual()})\n`)
  process.stdout.write(`Requisições HTTP utilizadas: ${requisicoes}/${LIMITE_DE_REQUISICOES}\n\n`)
  process.stdout.write(
    '| Provedor | Modelo | Chat OK | Tool calls | Streaming | 429/reset | Observação |\n|---|---|---|---|---|---|---|\n',
  )
  for (const l of linhas) {
    process.stdout.write(
      `| ${l.id} | ${l.modelo} | ${l.chatOk} | ${l.toolCalls} | ${l.streaming} | ${l.limite429} | ${l.observacao} |\n`,
    )
  }
}

async function principal(): Promise<void> {
  if (Bun.env.CI === 'true' || Bun.env.CI === '1') {
    process.stdout.write('Ambiente de CI detectado: fumaca-real ignorada.\n')
    return
  }
  const home = homedir()
  const arquivoUsuario = join(home, '.config', 'hivecode', 'providers.json')
  const arquivo = existsSync(arquivoUsuario)
    ? arquivoUsuario
    : resolve(process.cwd(), 'providers.json')
  const configuracao = await new FonteDeConfiguracaoEmArquivo(arquivo).carregar()
  const leitor = LeitorDeChavesDeAmbiente.carregar({
    diretorioDoProjeto: process.cwd(),
    diretorioHome: home,
  })
  const ativos = configuracao.provedores
    .filter((p) => p.ligado)
    .flatMap((p) => {
      const chave = leitor.obterChave(p.variavelDaChave)
      return chave ? [{ provedor: p, chave }] : []
    })
  if (ativos.length === 0) {
    process.stdout.write('Nenhuma chave de provedor encontrada. fumaca-real ignorada.\n')
    return
  }
  const contador = { total: 0 }
  const buscarHttp = criarFetchComOrcamento(contador)
  const linhas: ResultadoLinha[] = []
  for (const item of ativos.slice(0, 5)) {
    if (contador.total + 2 > LIMITE_DE_REQUISICOES) break
    linhas.push(await testarProvedor(item.provedor, item.chave, buscarHttp))
  }
  imprimirRelatorio(linhas, contador.total)
}

await principal()
