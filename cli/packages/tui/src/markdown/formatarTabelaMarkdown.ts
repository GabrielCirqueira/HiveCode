import {
  analisarInlineMarkdown,
  type SegmentoInlineMarkdown,
  textoVisivelInline,
} from '@tui/markdown/analisarInlineMarkdown'
import type { EstiloDeBordaDoTema } from '@tui/temas/TemaDoHivecode'

export type CelulaFormatada = {
  readonly segmentos: readonly SegmentoInlineMarkdown[]
  readonly preenchimento: string
}

type LinhaDeTabelaFormatada = {
  readonly id: string
  readonly texto: string
  readonly celulas: readonly CelulaFormatada[]
}

export type TabelaFormatada = {
  readonly bordaSuperior: string
  readonly cabecalho: string
  readonly celulasCabecalho: readonly CelulaFormatada[]
  readonly bordaDivisoria: string
  readonly linhas: readonly LinhaDeTabelaFormatada[]
  readonly bordaInferior: string
  readonly vertical: string
}

type CaracteresDeTabela = {
  readonly cantoSupEsq: string
  readonly cantoSupDir: string
  readonly cantoInfEsq: string
  readonly cantoInfDir: string
  readonly cruzSup: string
  readonly cruzMeio: string
  readonly cruzInf: string
  readonly junEsq: string
  readonly junDir: string
  readonly horizontal: string
  readonly vertical: string
}

const LARGURA_MAXIMA_COLUNA = 36

const BORDAS_UNICODE: CaracteresDeTabela = {
  cantoSupEsq: '┌',
  cantoSupDir: '┐',
  cantoInfEsq: '└',
  cantoInfDir: '┘',
  cruzSup: '┬',
  cruzMeio: '┼',
  cruzInf: '┴',
  junEsq: '├',
  junDir: '┤',
  horizontal: '─',
  vertical: '│',
}

const BORDAS_ASCII: CaracteresDeTabela = {
  cantoSupEsq: '+',
  cantoSupDir: '+',
  cantoInfEsq: '+',
  cantoInfDir: '+',
  cruzSup: '+',
  cruzMeio: '+',
  cruzInf: '+',
  junEsq: '+',
  junDir: '+',
  horizontal: '-',
  vertical: '|',
}

function quebrarTextoEmLinhas(texto: string, larguraMaxima: number): readonly string[] {
  const visivel = textoVisivelInline(texto)
  if (visivel.length <= larguraMaxima) {
    return [texto]
  }
  const partes: string[] = []
  let restante = visivel
  while (restante.length > larguraMaxima) {
    const corte = restante.lastIndexOf(' ', larguraMaxima)
    const posicao = corte > 4 ? corte : larguraMaxima
    partes.push(restante.slice(0, posicao).trimEnd())
    restante = restante.slice(posicao).trimStart()
  }
  if (restante.length > 0) {
    partes.push(restante)
  }
  return partes
}

function calcularLargurasDasColunas(
  cabecalhos: readonly string[],
  linhas: readonly (readonly string[])[],
  larguraMaxima: number,
): readonly number[] {
  const totalColunas = Math.max(cabecalhos.length, ...linhas.map((linha) => linha.length))
  return Array.from({ length: totalColunas }, (_, indice) => {
    const larguraCabecalho = textoVisivelInline(cabecalhos[indice] ?? '').length
    const maiorCelula = linhas.reduce(
      (maior, linha) => Math.max(maior, textoVisivelInline(linha[indice] ?? '').length),
      larguraCabecalho,
    )
    return Math.min(larguraMaxima, Math.max(3, maiorCelula))
  })
}

function montarBordaHorizontal(
  larguras: readonly number[],
  pontos: { readonly e: string; readonly m: string; readonly d: string; readonly h: string },
): string {
  return `${pontos.e}${larguras.map((l) => pontos.h.repeat(l + 2)).join(pontos.m)}${pontos.d}`
}

function montarCelula(bruto: string, largura: number): CelulaFormatada {
  const visivel = textoVisivelInline(bruto)
  const falta = Math.max(0, largura - visivel.length)
  return {
    segmentos: analisarInlineMarkdown(bruto),
    preenchimento: ' '.repeat(falta),
  }
}

function montarLinhaDeCelulas(
  brutas: readonly string[],
  larguras: readonly number[],
  vertical: string,
): { readonly texto: string; readonly celulas: readonly CelulaFormatada[] } {
  const celulas = larguras.map((largura, i) => montarCelula(brutas[i] ?? '', largura))
  const texto = `${vertical}${larguras
    .map((largura, i) => ` ${textoVisivelInline(brutas[i] ?? '').padEnd(largura)} `)
    .join(vertical)}${vertical}`
  return { texto, celulas }
}

function expandirLinhaEmSublinhas(
  linha: readonly string[],
  larguras: readonly number[],
  vertical: string,
  indiceLinha: number,
): readonly LinhaDeTabelaFormatada[] {
  const quebradas = larguras.map((largura, col) => quebrarTextoEmLinhas(linha[col] ?? '', largura))
  const altura = Math.max(1, ...quebradas.map((q) => q.length))
  return Array.from({ length: altura }, (_, sub) => {
    const fatia = quebradas.map((coluna) => coluna[sub] ?? '')
    const { texto, celulas } = montarLinhaDeCelulas(fatia, larguras, vertical)
    return { id: `linha-tabela-${indiceLinha + 1}-${sub + 1}`, texto, celulas }
  })
}

export function formatarTabelaMarkdown(
  cabecalhos: readonly string[],
  linhas: readonly (readonly string[])[],
  estiloDeBorda: EstiloDeBordaDoTema,
  opcoes: { readonly suportaUnicode?: boolean; readonly larguraMaximaColuna?: number } = {},
): TabelaFormatada {
  const usarUnicode = opcoes.suportaUnicode ?? estiloDeBorda === 'rounded'
  const chars = usarUnicode ? BORDAS_UNICODE : BORDAS_ASCII
  const larguras = calcularLargurasDasColunas(
    cabecalhos,
    linhas,
    opcoes.larguraMaximaColuna ?? LARGURA_MAXIMA_COLUNA,
  )
  const cabecalhoMontado = montarLinhaDeCelulas(cabecalhos, larguras, chars.vertical)
  const linhasFormatadas = linhas.flatMap((linha, i) =>
    expandirLinhaEmSublinhas(linha, larguras, chars.vertical, i),
  )

  return {
    bordaSuperior: montarBordaHorizontal(larguras, {
      e: chars.cantoSupEsq,
      m: chars.cruzSup,
      d: chars.cantoSupDir,
      h: chars.horizontal,
    }),
    cabecalho: cabecalhoMontado.texto,
    celulasCabecalho: cabecalhoMontado.celulas,
    bordaDivisoria: montarBordaHorizontal(larguras, {
      e: chars.junEsq,
      m: chars.cruzMeio,
      d: chars.junDir,
      h: chars.horizontal,
    }),
    linhas: linhasFormatadas,
    bordaInferior: montarBordaHorizontal(larguras, {
      e: chars.cantoInfEsq,
      m: chars.cruzInf,
      d: chars.cantoInfDir,
      h: chars.horizontal,
    }),
    vertical: chars.vertical,
  }
}
