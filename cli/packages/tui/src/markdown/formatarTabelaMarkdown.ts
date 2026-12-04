import type { EstiloDeBordaDoTema } from '@tui/temas/TemaDoHivecode'

type LinhaDeTabelaFormatada = {
  readonly id: string
  readonly texto: string
}

export type TabelaFormatada = {
  readonly bordaSuperior: string
  readonly cabecalho: string
  readonly bordaDivisoria: string
  readonly linhas: readonly LinhaDeTabelaFormatada[]
  readonly bordaInferior: string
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

type PontosDaBorda = {
  readonly esquerda: string
  readonly meio: string
  readonly direita: string
  readonly horizontal: string
}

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

function calcularLargurasDasColunas(
  cabecalhos: readonly string[],
  linhas: readonly (readonly string[])[],
): readonly number[] {
  const totalColunas = Math.max(cabecalhos.length, ...linhas.map((linha) => linha.length))
  return Array.from({ length: totalColunas }, (_, indice) => {
    const larguraCabecalho = (cabecalhos[indice] ?? '').length
    const maiorCelula = linhas.reduce(
      (maior, linha) => Math.max(maior, (linha[indice] ?? '').length),
      larguraCabecalho,
    )
    return Math.max(3, maiorCelula)
  })
}

function montarBordaHorizontal(larguras: readonly number[], pontos: PontosDaBorda): string {
  const segmentos = larguras.map((largura) => pontos.horizontal.repeat(largura + 2))
  return `${pontos.esquerda}${segmentos.join(pontos.meio)}${pontos.direita}`
}

function montarLinhaDeCelulas(
  celulas: readonly string[],
  larguras: readonly number[],
  vertical: string,
): string {
  const preenchidas = larguras.map(
    (largura, indice) => ` ${(celulas[indice] ?? '').padEnd(largura)} `,
  )
  return `${vertical}${preenchidas.join(vertical)}${vertical}`
}

export function formatarTabelaMarkdown(
  cabecalhos: readonly string[],
  linhas: readonly (readonly string[])[],
  estiloDeBorda: EstiloDeBordaDoTema,
): TabelaFormatada {
  const chars = estiloDeBorda === 'rounded' ? BORDAS_UNICODE : BORDAS_ASCII
  const larguras = calcularLargurasDasColunas(cabecalhos, linhas)

  return {
    bordaSuperior: montarBordaHorizontal(larguras, {
      esquerda: chars.cantoSupEsq,
      meio: chars.cruzSup,
      direita: chars.cantoSupDir,
      horizontal: chars.horizontal,
    }),
    cabecalho: montarLinhaDeCelulas(cabecalhos, larguras, chars.vertical),
    bordaDivisoria: montarBordaHorizontal(larguras, {
      esquerda: chars.junEsq,
      meio: chars.cruzMeio,
      direita: chars.junDir,
      horizontal: chars.horizontal,
    }),
    linhas: linhas.map((linha, indice) => ({
      id: `linha-tabela-${indice + 1}`,
      texto: montarLinhaDeCelulas(linha, larguras, chars.vertical),
    })),
    bordaInferior: montarBordaHorizontal(larguras, {
      esquerda: chars.cantoInfEsq,
      meio: chars.cruzInf,
      direita: chars.cantoInfDir,
      horizontal: chars.horizontal,
    }),
  }
}
