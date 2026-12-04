import { extrairOperacoesDeDiff, type OperacaoDeLinhaDeDiff } from '@tui/diff/calcularLinhasDeDiff'

export type ModoDeDiff = 'unificado' | 'lado_a_lado'

export type EntradaDeDiffDeArquivo = {
  readonly caminho: string
  readonly conteudoAnterior: string
  readonly conteudoNovo: string
  readonly criado: boolean
}

export type AlteracaoVisualDeArquivo = {
  readonly caminho: string
  readonly patchUnificado: string
  readonly linhasAdicionadas: number
  readonly linhasRemovidas: number
  readonly criado: boolean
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

function formatarOperacoesComoPatch(
  caminho: string,
  operacoes: readonly OperacaoDeLinhaDeDiff[],
  totalAntigas: number,
  totalNovas: number,
): string {
  const corpo = operacoes.map((op) => {
    if (op.tipo === 'adicionada') {
      return `+${op.texto}`
    }
    if (op.tipo === 'removida') {
      return `-${op.texto}`
    }
    return ` ${op.texto}`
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

export function inferirTipoDeArquivo(caminho: string): string | undefined {
  const indicePonto = caminho.lastIndexOf('.')
  if (indicePonto === -1 || indicePonto === caminho.length - 1) {
    return undefined
  }
  const extensao = caminho.slice(indicePonto + 1).toLowerCase()
  return EXTENSOES_PARA_LINGUAGEM[extensao]
}

export function gerarAlteracaoVisualDeArquivo(
  entrada: EntradaDeDiffDeArquivo,
): AlteracaoVisualDeArquivo {
  const antigas = dividirLinhas(entrada.conteudoAnterior)
  const novas = dividirLinhas(entrada.conteudoNovo)
  const operacoes = extrairOperacoesDeDiff(antigas, novas)
  const linhasAdicionadas = operacoes.filter((op) => op.tipo === 'adicionada').length
  const linhasRemovidas = operacoes.filter((op) => op.tipo === 'removida').length
  const filetype = inferirTipoDeArquivo(entrada.caminho)

  return {
    caminho: entrada.caminho,
    patchUnificado: formatarOperacoesComoPatch(
      entrada.caminho,
      operacoes,
      antigas.length,
      novas.length,
    ),
    linhasAdicionadas,
    linhasRemovidas,
    criado: entrada.criado,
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
