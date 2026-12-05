import { ocultarSegredos } from '@hivecode/core'
import { extrairOperacoesDeDiff, type OperacaoDeLinhaDeDiff } from '@tui/diff/calcularLinhasDeDiff'
import {
  CONTEXTO_PADRAO_DE_DIFF,
  calcularSegmentosDeDiff,
  formatarTrechosComoPatch,
  LIMITE_LINHAS_ARQUIVO_CRIADO,
  type SegmentoDeDiff,
  type TrechoDeDiff,
} from '@tui/diff/calcularTrechosDeDiff'

export type ModoDeDiff = 'unificado' | 'lado_a_lado'

export type EntradaDeDiffDeArquivo = {
  readonly caminho: string
  readonly conteudoAnterior: string
  readonly conteudoNovo: string
  readonly criado: boolean
  readonly segredos?: readonly string[]
}

export type AlteracaoVisualDeArquivo = {
  readonly caminho: string
  readonly patchUnificado: string
  readonly patchCompleto: string
  readonly segmentos: readonly SegmentoDeDiff[]
  readonly linhasOcultasTotais: number
  readonly linhasAdicionadas: number
  readonly linhasRemovidas: number
  readonly criado: boolean
  readonly removido: boolean
  readonly filetype?: string
}

export type ResumoDeArquivoAlterado = {
  readonly caminho: string
  readonly adicionadas: number
  readonly removidas: number
  readonly criado: boolean
}

export type ResumoDeArquivosAlterados = {
  readonly totalDeArquivos: number
  readonly totalAdicionadas: number
  readonly totalRemovidas: number
  readonly arquivos: readonly ResumoDeArquivoAlterado[]
}

const EXTENSOES_PARA_LINGUAGEM: Readonly<Record<string, string>> = {
  ts: 'typescript',
  tsx: 'typescript',
  js: 'javascript',
  jsx: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  php: 'php',
  py: 'python',
  json: 'json',
  md: 'markdown',
  sh: 'bash',
  bash: 'bash',
  yml: 'yaml',
  yaml: 'yaml',
  css: 'css',
  html: 'html',
  sql: 'sql',
  rs: 'rust',
  go: 'go',
}

function dividirLinhas(conteudo: string): readonly string[] {
  if (conteudo.length === 0) {
    return []
  }
  return conteudo.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n')
}

function formatarOperacoesCompletas(
  caminho: string,
  operacoes: readonly OperacaoDeLinhaDeDiff[],
  totalAntigas: number,
  totalNovas: number,
): string {
  const corpo = operacoes.map((op) => {
    const sinal = op.tipo === 'adicionada' ? '+' : op.tipo === 'removida' ? '-' : ' '
    return `${sinal}${op.texto}`
  })
  const inicioAntigo = totalAntigas === 0 ? 0 : 1
  const inicioNovo = totalNovas === 0 ? 0 : 1
  return [
    `--- a/${caminho}`,
    `+++ b/${caminho}`,
    `@@ -${inicioAntigo},${totalAntigas} +${inicioNovo},${totalNovas} @@`,
    ...corpo,
    '',
  ].join('\n')
}

function montarTrechosRecolhidosParaCriacao(novas: readonly string[]): {
  readonly trechos: readonly TrechoDeDiff[]
  readonly ocultas: number
} {
  const visiveis = novas.slice(0, LIMITE_LINHAS_ARQUIVO_CRIADO)
  const ocultas = Math.max(0, novas.length - visiveis.length)
  const trecho: TrechoDeDiff = {
    id: 'trecho-criado',
    inicioAntigo: 0,
    totalAntigo: 0,
    inicioNovo: visiveis.length > 0 ? 1 : 0,
    totalNovo: visiveis.length,
    linhas: visiveis.map((texto, idx) => ({ tipo: 'adicionada', texto, linhaNova: idx + 1 })),
  }
  return { trechos: [trecho], ocultas }
}

export function inferirTipoDeArquivo(caminho: string): string | undefined {
  const indicePonto = caminho.lastIndexOf('.')
  if (indicePonto === -1 || indicePonto === caminho.length - 1) {
    return undefined
  }
  const extensao = caminho.slice(indicePonto + 1).toLowerCase()
  return EXTENSOES_PARA_LINGUAGEM[extensao]
}

function selecionarTrechosEContagem(
  entrada: EntradaDeDiffDeArquivo,
  novas: readonly string[],
  segmentos: readonly SegmentoDeDiff[],
): { readonly trechos: readonly TrechoDeDiff[]; readonly ocultas: number } {
  if (entrada.criado && novas.length > LIMITE_LINHAS_ARQUIVO_CRIADO) {
    return montarTrechosRecolhidosParaCriacao(novas)
  }
  const trechos = segmentos
    .filter((s): s is Extract<SegmentoDeDiff, { readonly tipo: 'trecho' }> => s.tipo === 'trecho')
    .map((s) => s.trecho)
  const ocultas = segmentos
    .filter((s): s is Extract<SegmentoDeDiff, { readonly tipo: 'oculto' }> => s.tipo === 'oculto')
    .reduce((acc, s) => acc + s.quantidade, 0)
  return { trechos, ocultas }
}

export function gerarAlteracaoVisualDeArquivo(
  entrada: EntradaDeDiffDeArquivo,
): AlteracaoVisualDeArquivo {
  const segredos = entrada.segredos ?? []
  const limpar = (t: string) => (segredos.length > 0 ? ocultarSegredos(t, segredos) : t)
  const antigas = dividirLinhas(limpar(entrada.conteudoAnterior))
  const novas = dividirLinhas(limpar(entrada.conteudoNovo))
  const operacoes = extrairOperacoesDeDiff(antigas, novas)
  const segmentos = calcularSegmentosDeDiff(operacoes, CONTEXTO_PADRAO_DE_DIFF)
  const patchCompleto = formatarOperacoesCompletas(
    entrada.caminho,
    operacoes,
    antigas.length,
    novas.length,
  )
  const { trechos, ocultas } = selecionarTrechosEContagem(entrada, novas, segmentos)
  const filetype = inferirTipoDeArquivo(entrada.caminho)
  return {
    caminho: entrada.caminho,
    patchUnificado:
      trechos.length > 0 ? formatarTrechosComoPatch(entrada.caminho, trechos) : patchCompleto,
    patchCompleto,
    segmentos,
    linhasOcultasTotais: ocultas,
    linhasAdicionadas: operacoes.filter((op) => op.tipo === 'adicionada').length,
    linhasRemovidas: operacoes.filter((op) => op.tipo === 'removida').length,
    criado: entrada.criado,
    removido: !entrada.criado && antigas.length > 0 && novas.length === 0,
    ...(filetype !== undefined ? { filetype } : {}),
  }
}

export function resumirArquivosAlterados(
  alteracoes: readonly AlteracaoVisualDeArquivo[],
): ResumoDeArquivosAlterados {
  const mapa = new Map<string, ResumoDeArquivoAlterado>()
  for (const item of alteracoes) {
    const anterior = mapa.get(item.caminho)
    mapa.set(item.caminho, {
      caminho: item.caminho,
      adicionadas: (anterior?.adicionadas ?? 0) + item.linhasAdicionadas,
      removidas: (anterior?.removidas ?? 0) + item.linhasRemovidas,
      criado: Boolean(anterior?.criado) || item.criado,
    })
  }
  const arquivos = Array.from(mapa.values())
  const totalAdicionadas = arquivos.reduce((soma, item) => soma + item.adicionadas, 0)
  const totalRemovidas = arquivos.reduce((soma, item) => soma + item.removidas, 0)
  return {
    totalDeArquivos: arquivos.length,
    totalAdicionadas,
    totalRemovidas,
    arquivos,
  }
}
