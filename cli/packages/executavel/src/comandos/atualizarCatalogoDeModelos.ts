import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import type { ConfiguracaoDeProvedor } from '@hivecode/core'
import { z } from 'zod'

const MAXIMO_SUGESTOES = 5

const EsquemaListaDeModelos = z.object({
  data: z.array(z.object({ id: z.string().min(1) })),
})

export type ResultadoDeVerificacaoDeModelo = {
  readonly provedorId: string
  readonly modeloAtual: string
  readonly existe: boolean
  readonly sugestoes: readonly string[]
}

function normalizarIdDeModelo(id: string): string {
  return id.replace(/^models\//, '')
}

function pontuarSemelhanca(alvo: string, candidato: string, preferirFree: boolean): number {
  const partesAlvo = normalizarIdDeModelo(alvo)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((p) => p.length > 1)
  const baixo = candidato.toLowerCase()
  let pontos = 0
  for (const parte of partesAlvo) {
    if (baixo.includes(parte)) {
      pontos += 10
    }
  }
  if (preferirFree && baixo.endsWith(':free')) {
    pontos += 25
  }
  return pontos
}

export function sugerirModelosParecidos(
  provedor: ConfiguracaoDeProvedor,
  modelosDisponiveis: readonly string[],
): ResultadoDeVerificacaoDeModelo {
  const normalizados = modelosDisponiveis.map(normalizarIdDeModelo)
  const alvoNormalizado = normalizarIdDeModelo(provedor.modelo)
  const existe = normalizados.includes(alvoNormalizado)
  if (existe) {
    return { provedorId: provedor.id, modeloAtual: provedor.modelo, existe: true, sugestoes: [] }
  }
  const preferirFree = provedor.id.toLowerCase().includes('openrouter')
  const filtrados = preferirFree
    ? normalizados.filter((id) => id.endsWith(':free') || id === 'openrouter/free')
    : normalizados
  const base = filtrados.length > 0 ? filtrados : normalizados
  const ordenados = [...base].sort(
    (a, b) =>
      pontuarSemelhanca(provedor.modelo, b, preferirFree) -
        pontuarSemelhanca(provedor.modelo, a, preferirFree) || a.localeCompare(b),
  )
  return {
    provedorId: provedor.id,
    modeloAtual: provedor.modelo,
    existe: false,
    sugestoes: ordenados.slice(0, MAXIMO_SUGESTOES),
  }
}

export async function buscarModelosDoProvedor(
  provedor: ConfiguracaoDeProvedor,
  chave: string,
  buscarHttp: typeof fetch,
  sinal: AbortSignal,
): Promise<{ readonly status: number; readonly modelos?: readonly string[] }> {
  const resposta = await buscarHttp(`${provedor.urlBase}/models`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${chave}` },
    signal: sinal,
  })
  if (!resposta.ok) {
    return { status: resposta.status }
  }
  try {
    const bruto: unknown = await resposta.json()
    const validado = EsquemaListaDeModelos.safeParse(bruto)
    if (!validado.success) {
      return { status: resposta.status, modelos: [] }
    }
    return { status: resposta.status, modelos: validado.data.data.map((m) => m.id) }
  } catch {
    return { status: resposta.status, modelos: [] }
  }
}

export function aplicarAtualizacoesEmProvidersJson(
  caminho: string,
  substituicoes: Readonly<Record<string, string>>,
): boolean {
  if (Object.keys(substituicoes).length === 0) {
    return false
  }
  const conteudoOriginal = readFileSync(caminho, 'utf8')
  const dados = JSON.parse(conteudoOriginal) as {
    provedores?: Array<Record<string, unknown>>
  }
  if (!Array.isArray(dados.provedores)) {
    return false
  }
  let alterou = false
  for (const item of dados.provedores) {
    const id = typeof item.id === 'string' ? item.id : undefined
    const novoModelo = id ? substituicoes[id] : undefined
    if (novoModelo !== undefined) {
      item.modelo = novoModelo
      alterou = true
    }
  }
  if (!alterou) {
    return false
  }
  copyFileSync(caminho, `${caminho}.bak`)
  writeFileSync(caminho, `${JSON.stringify(dados, null, 2)}\n`, 'utf8')
  return true
}
