import type { OperacaoDeLinhaDeDiff } from '@tui/diff/calcularLinhasDeDiff'

export const CONTEXTO_PADRAO_DE_DIFF = 3
export const LIMITE_LINHAS_ARQUIVO_CRIADO = 40

export type TrechoDePalavra = {
  readonly texto: string
  readonly alterado: boolean
}

type LinhaNumeradaDeDiff = OperacaoDeLinhaDeDiff & {
  readonly linhaAntiga?: number
  readonly linhaNova?: number
}

export type TrechoDeDiff = {
  readonly id: string
  readonly inicioAntigo: number
  readonly totalAntigo: number
  readonly inicioNovo: number
  readonly totalNovo: number
  readonly linhas: readonly LinhaNumeradaDeDiff[]
}

export type SegmentoDeDiff =
  | { readonly tipo: 'trecho'; readonly trecho: TrechoDeDiff }
  | { readonly tipo: 'oculto'; readonly id: string; readonly quantidade: number }

function numerarOperacoesDeDiff(
  operacoes: readonly OperacaoDeLinhaDeDiff[],
): readonly LinhaNumeradaDeDiff[] {
  let antiga = 1
  let nova = 1
  return operacoes.map((op) => {
    if (op.tipo === 'igual') {
      return { ...op, linhaAntiga: antiga++, linhaNova: nova++ }
    }
    if (op.tipo === 'removida') {
      return { ...op, linhaAntiga: antiga++ }
    }
    return { ...op, linhaNova: nova++ }
  })
}

function encontrarIntervalosDeTrechos(
  numeradas: readonly LinhaNumeradaDeDiff[],
  contexto: number,
): readonly (readonly [number, number])[] {
  const brutos: [number, number][] = []
  for (let i = 0; i < numeradas.length; i++) {
    if (numeradas[i]?.tipo !== 'igual') {
      const inicio = Math.max(0, i - contexto)
      const fim = Math.min(numeradas.length - 1, i + contexto)
      const ultimo = brutos.at(-1)
      if (ultimo && inicio <= ultimo[1] + 1) {
        ultimo[1] = Math.max(ultimo[1], fim)
      } else {
        brutos.push([inicio, fim])
      }
    }
  }
  return brutos
}

function construirTrecho(
  numeradas: readonly LinhaNumeradaDeDiff[],
  inicio: number,
  fim: number,
  indice: number,
): TrechoDeDiff {
  const fatia = numeradas.slice(inicio, fim + 1)
  const primeiraAntiga = fatia.find((l) => l.linhaAntiga !== undefined)?.linhaAntiga ?? 0
  const primeiraNova = fatia.find((l) => l.linhaNova !== undefined)?.linhaNova ?? 0
  const totalAntigo = fatia.filter((l) => l.tipo !== 'adicionada').length
  const totalNovo = fatia.filter((l) => l.tipo !== 'removida').length
  return {
    id: `trecho-${indice + 1}`,
    inicioAntigo: totalAntigo === 0 ? 0 : primeiraAntiga,
    totalAntigo,
    inicioNovo: totalNovo === 0 ? 0 : primeiraNova,
    totalNovo,
    linhas: fatia,
  }
}

export function calcularSegmentosDeDiff(
  operacoes: readonly OperacaoDeLinhaDeDiff[],
  contexto: number = CONTEXTO_PADRAO_DE_DIFF,
): readonly SegmentoDeDiff[] {
  const numeradas = numerarOperacoesDeDiff(operacoes)
  const intervalos = encontrarIntervalosDeTrechos(numeradas, contexto)
  if (intervalos.length === 0) {
    return numeradas.length > 0
      ? [{ tipo: 'oculto', id: 'oculto-0', quantidade: numeradas.length }]
      : []
  }
  const segmentos: SegmentoDeDiff[] = []
  let cursor = 0
  for (let i = 0; i < intervalos.length; i++) {
    const intervalo = intervalos[i]
    if (!intervalo) {
      continue
    }
    const [inicio, fim] = intervalo
    if (inicio > cursor) {
      segmentos.push({ tipo: 'oculto', id: `oculto-${i}`, quantidade: inicio - cursor })
    }
    segmentos.push({ tipo: 'trecho', trecho: construirTrecho(numeradas, inicio, fim, i) })
    cursor = fim + 1
  }
  if (cursor < numeradas.length) {
    segmentos.push({
      tipo: 'oculto',
      id: `oculto-${intervalos.length}`,
      quantidade: numeradas.length - cursor,
    })
  }
  return segmentos
}

export function formatarTrechosComoPatch(
  caminho: string,
  trechos: readonly TrechoDeDiff[],
): string {
  const linhasSaida = [`--- a/${caminho}`, `+++ b/${caminho}`]
  for (const trecho of trechos) {
    linhasSaida.push(
      `@@ -${trecho.inicioAntigo},${trecho.totalAntigo} +${trecho.inicioNovo},${trecho.totalNovo} @@`,
    )
    for (const op of trecho.linhas) {
      const sinal = op.tipo === 'adicionada' ? '+' : op.tipo === 'removida' ? '-' : ' '
      linhasSaida.push(`${sinal}${op.texto}`)
    }
  }
  linhasSaida.push('')
  return linhasSaida.join('\n')
}

export function calcularDiferencaPorPalavras(
  antiga: string,
  nova: string,
): {
  readonly removida: readonly TrechoDePalavra[]
  readonly adicionada: readonly TrechoDePalavra[]
} {
  const tokensA = antiga.split(/(\s+)/)
  const tokensB = nova.split(/(\s+)/)
  let prefixo = 0
  const limite = Math.min(tokensA.length, tokensB.length)
  while (prefixo < limite && tokensA[prefixo] === tokensB[prefixo]) {
    prefixo += 1
  }
  let sufixo = 0
  while (
    sufixo < limite - prefixo &&
    tokensA[tokensA.length - 1 - sufixo] === tokensB[tokensB.length - 1 - sufixo]
  ) {
    sufixo += 1
  }
  const montar = (tokens: readonly string[]): readonly TrechoDePalavra[] => {
    const inicio = tokens.slice(0, prefixo).join('')
    const meio = tokens.slice(prefixo, tokens.length - sufixo).join('')
    const fim = sufixo > 0 ? tokens.slice(tokens.length - sufixo).join('') : ''
    return [
      ...(inicio.length > 0 ? [{ texto: inicio, alterado: false }] : []),
      ...(meio.length > 0 ? [{ texto: meio, alterado: true }] : []),
      ...(fim.length > 0 ? [{ texto: fim, alterado: false }] : []),
    ]
  }
  return { removida: montar(tokensA), adicionada: montar(tokensB) }
}
