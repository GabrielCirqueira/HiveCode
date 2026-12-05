import { createHash } from 'node:crypto'
import { chmodSync, renameSync, writeFileSync } from 'node:fs'
import { VERSAO_DO_HIVECODE } from '@hivecode/core'
import { z } from 'zod'

const REPOSITORIO_PADRAO = 'GabrielCirqueira/HiveCode'

const EsquemaReleaseGithub = z.object({
  tag_name: z.string(),
  draft: z.boolean().optional(),
  prerelease: z.boolean().optional(),
})

export type OpcoesDeAtualizacao = {
  readonly apenasVerificar?: boolean
  readonly repositorio?: string
  readonly versaoAtual?: string
  readonly plataforma?: NodeJS.Platform
  readonly arquitetura?: string
  readonly caminhoBinario?: string
  readonly buscarHttp?: typeof fetch
}

export type ResultadoDeAtualizacao = {
  readonly codigoDeSaida: number
  readonly saida: string
}

export function compararSemver(a: string, b: string): number {
  const pa = a
    .replace(/^v/, '')
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0)
  const pb = b
    .replace(/^v/, '')
    .split('.')
    .map((n) => Number.parseInt(n, 10) || 0)
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (diff !== 0) {
      return diff
    }
  }
  return 0
}

function nomeDoAsset(plataforma: NodeJS.Platform, arquitetura: string): string {
  const arch = arquitetura === 'arm64' ? 'arm64' : 'x64'
  if (plataforma === 'win32') {
    return `hivecode-windows-${arch}.exe`
  }
  const os = plataforma === 'darwin' ? 'darwin' : 'linux'
  return `hivecode-${os}-${arch}`
}

function extrairChecksum(conteudo: string, asset: string): string | undefined {
  for (const linha of conteudo.split('\n')) {
    const partes = linha.trim().split(/\s+/)
    const hash = partes[0]?.toLowerCase()
    const nome = partes[1]?.replace(/^\*/, '')
    if (hash && nome === asset) {
      return hash
    }
  }
  return undefined
}

async function obterUltimaTagEstavel(
  repositorio: string,
  buscarHttp: typeof fetch,
): Promise<string | undefined> {
  const resposta = await buscarHttp(`https://api.github.com/repos/${repositorio}/releases`, {
    headers: { 'User-Agent': 'hivecode-cli' },
  })
  if (resposta.status === 403 || resposta.status === 429) {
    throw new Error(`Limite da API do GitHub atingido (HTTP ${resposta.status}).`)
  }
  if (!resposta.ok) {
    throw new Error(`Falha ao consultar releases (HTTP ${resposta.status}).`)
  }
  const lista = z.array(EsquemaReleaseGithub).parse(await resposta.json())
  const estavel = lista.find(
    (rel) => rel.tag_name.startsWith('hivecode-v') && !rel.draft && !rel.prerelease,
  )
  return estavel?.tag_name
}

async function baixarEInstalar(params: {
  readonly repositorio: string
  readonly tag: string
  readonly asset: string
  readonly caminhoBinario: string
  readonly buscarHttp: typeof fetch
}): Promise<ResultadoDeAtualizacao> {
  const base = `https://github.com/${params.repositorio}/releases/download/${params.tag}`
  const [resBin, resSum] = await Promise.all([
    params.buscarHttp(`${base}/${params.asset}`),
    params.buscarHttp(`${base}/SHA256SUMS`),
  ])
  if (!resBin.ok || !resSum.ok) {
    return {
      codigoDeSaida: 1,
      saida: `Falha ao baixar release ${params.tag} (binário: ${resBin.status}, checksums: ${resSum.status}).\n`,
    }
  }
  const bytes = Buffer.from(await resBin.arrayBuffer())
  const esperado = extrairChecksum(await resSum.text(), params.asset)
  const obtido = createHash('sha256').update(bytes).digest('hex')
  if (!esperado || obtido !== esperado) {
    return {
      codigoDeSaida: 1,
      saida: `Checksum SHA256 inválido para ${params.asset}. Atualização abortada.\n`,
    }
  }
  const temporario = `${params.caminhoBinario}.tmp.${Date.now()}`
  writeFileSync(temporario, bytes)
  chmodSync(temporario, 0o755)
  renameSync(temporario, params.caminhoBinario)
  return {
    codigoDeSaida: 0,
    saida: `Hivecode atualizado para ${params.tag} (SHA256 verificado).\n`,
  }
}

async function processarAtualizacao(
  opcoes: OpcoesDeAtualizacao,
  repositorio: string,
  versaoAtual: string,
  buscarHttp: typeof fetch,
): Promise<ResultadoDeAtualizacao> {
  const tag = await obterUltimaTagEstavel(repositorio, buscarHttp)
  if (!tag) {
    return { codigoDeSaida: 0, saida: 'Nenhuma release estável disponível.\n' }
  }
  const versaoRemota = tag.replace(/^hivecode-v/, '')
  if (compararSemver(versaoRemota, versaoAtual) <= 0) {
    return { codigoDeSaida: 0, saida: `Hivecode já está atualizado (versão ${versaoAtual}).\n` }
  }
  if (opcoes.apenasVerificar) {
    return {
      codigoDeSaida: 0,
      saida: `Nova versão disponível: ${versaoRemota} (atual: ${versaoAtual}). Execute "hivecode atualizar".\n`,
    }
  }
  const asset = nomeDoAsset(
    opcoes.plataforma ?? process.platform,
    opcoes.arquitetura ?? process.arch,
  )
  return await baixarEInstalar({
    repositorio,
    tag,
    asset,
    caminhoBinario: opcoes.caminhoBinario ?? process.execPath,
    buscarHttp,
  })
}

export async function executarAtualizar(
  opcoes: OpcoesDeAtualizacao = {},
): Promise<ResultadoDeAtualizacao> {
  const repositorio = opcoes.repositorio ?? REPOSITORIO_PADRAO
  const versaoAtual = opcoes.versaoAtual ?? VERSAO_DO_HIVECODE
  const buscarHttp = opcoes.buscarHttp ?? fetch
  try {
    return await processarAtualizacao(opcoes, repositorio, versaoAtual, buscarHttp)
  } catch (erro: unknown) {
    const msg = erro instanceof Error ? erro.message : String(erro)
    return { codigoDeSaida: 1, saida: `Erro ao atualizar: ${msg}\n` }
  }
}
