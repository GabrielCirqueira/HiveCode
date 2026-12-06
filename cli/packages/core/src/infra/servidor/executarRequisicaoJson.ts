import { type CodigoDeErroDoServidor, ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
import { EsquemaErroDoServidor } from '@/infra/servidor/esquemas/esquemasDoServidor'

export type FuncaoHttpDoServidor = (entrada: string | URL, init?: RequestInit) => Promise<Response>

export type OpcoesDeRequisicaoJson = {
  readonly metodo: 'GET' | 'POST' | 'PUT'
  readonly versaoDoCli: string
  readonly timeoutMs: number
  readonly buscarHttp: FuncaoHttpDoServidor
  readonly credencial?: string
  readonly corpo?: unknown
  readonly corpoBinario?: string | Uint8Array
  readonly codificacaoDeConteudo?: string
  readonly etagAnterior?: string
}

export type RespostaDeRequisicaoJson = {
  readonly status: number
  readonly dados: unknown
  readonly etag?: string
}

const CODIGOS_CONHECIDOS = new Set<CodigoDeErroDoServidor>([
  'dispositivo_revogado',
  'dispositivo_expirado',
  'token_expirado',
  'token_invalido',
  'token_ja_utilizado',
  'cli_desatualizado',
])

function normalizarCodigoDeErro(bruto: string | undefined, status: number): CodigoDeErroDoServidor {
  if (status === 426) {
    return 'cli_desatualizado'
  }
  if (bruto && CODIGOS_CONHECIDOS.has(bruto as CodigoDeErroDoServidor)) {
    return bruto as CodigoDeErroDoServidor
  }
  return 'erro_servidor'
}

function montarCabecalhos(opcoes: OpcoesDeRequisicaoJson): Record<string, string> {
  const cabecalhos: Record<string, string> = {
    Accept: 'application/json',
    'User-Agent': `hivecode-cli/${opcoes.versaoDoCli}`,
    'X-Hivecode-Cli': opcoes.versaoDoCli,
  }
  if (opcoes.credencial) cabecalhos.Authorization = `Bearer ${opcoes.credencial}`
  if (opcoes.etagAnterior) cabecalhos['If-None-Match'] = opcoes.etagAnterior
  if (opcoes.corpo !== undefined || opcoes.corpoBinario !== undefined) {
    cabecalhos['Content-Type'] = 'application/json'
  }
  if (opcoes.codificacaoDeConteudo) {
    cabecalhos['Content-Encoding'] = opcoes.codificacaoDeConteudo
  }
  return cabecalhos
}

async function lerJsonSeguro(resposta: Response): Promise<unknown> {
  try {
    return await resposta.json()
  } catch {
    return undefined
  }
}

function lancarErroHttp(status: number, dados: unknown): never {
  const erro = EsquemaErroDoServidor.safeParse(dados)
  const codigo = normalizarCodigoDeErro(erro.success ? erro.data.code : undefined, status)
  const mensagem =
    erro.success && erro.data.error
      ? erro.data.error
      : `O servidor respondeu com status HTTP ${status}.`
  if (codigo === 'cli_desatualizado') {
    throw ErroDeServidorWeb.cliDesatualizado(mensagem)
  }
  throw new ErroDeServidorWeb(mensagem, codigo, status)
}

function corpoDaRequisicao(opcoes: OpcoesDeRequisicaoJson): {
  readonly body?: string | Uint8Array
} {
  if (opcoes.corpoBinario !== undefined) {
    return { body: opcoes.corpoBinario }
  }
  if (opcoes.corpo !== undefined) {
    return { body: JSON.stringify(opcoes.corpo) }
  }
  return {}
}

export async function executarRequisicaoJson(
  url: string,
  opcoes: OpcoesDeRequisicaoJson,
): Promise<RespostaDeRequisicaoJson> {
  let resposta: Response
  try {
    resposta = await opcoes.buscarHttp(url, {
      method: opcoes.metodo,
      headers: montarCabecalhos(opcoes),
      ...corpoDaRequisicao(opcoes),
      signal: AbortSignal.timeout(opcoes.timeoutMs),
    })
  } catch {
    throw ErroDeServidorWeb.redeIndisponivel(url)
  }
  const etag = resposta.headers.get('etag') ?? undefined
  if (resposta.status === 304) {
    return { status: 304, dados: undefined, ...(etag ? { etag } : {}) }
  }
  const dados = await lerJsonSeguro(resposta)
  if (!resposta.ok) {
    lancarErroHttp(resposta.status, dados)
  }
  return { status: resposta.status, dados, ...(etag ? { etag } : {}) }
}
