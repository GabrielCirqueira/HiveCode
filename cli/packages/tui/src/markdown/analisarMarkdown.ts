export type BlocoDeMarkdown =
  | { readonly tipo: 'titulo'; readonly nivel: 1 | 2 | 3; readonly texto: string }
  | { readonly tipo: 'paragrafo'; readonly texto: string }
  | { readonly tipo: 'codigo'; readonly linguagem: string; readonly conteudo: string }
  | { readonly tipo: 'lista'; readonly ordenada: boolean; readonly itens: readonly string[] }
  | { readonly tipo: 'citacao'; readonly linhas: readonly string[] }
  | {
      readonly tipo: 'tabela'
      readonly cabecalhos: readonly string[]
      readonly linhas: readonly (readonly string[])[]
    }
  | { readonly tipo: 'separador' }

const PADRAO_TITULO = /^(#{1,3})\s+(.+)$/
const PADRAO_LISTA_NAO_ORDENADA = /^\s*[-*+]\s+(.+)$/
const PADRAO_LISTA_ORDENADA = /^\s*\d+\.\s+(.+)$/
const PADRAO_SEPARADOR_TABELA = /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/
const PADRAO_SEPARADOR_HORIZONTAL = /^\s*(?:---+|\*\*\*+|___+)\s*$/

function dividirCelulasDeTabela(linha: string): readonly string[] {
  const limpa = linha.trim().replace(/^\|/, '').replace(/\|$/, '')
  return limpa.split('|').map((celula) => celula.trim())
}

function ehInicioDeTabela(linhas: readonly string[], indice: number): boolean {
  const atual = linhas[indice] ?? ''
  const proxima = linhas[indice + 1] ?? ''
  return atual.includes('|') && PADRAO_SEPARADOR_TABELA.test(proxima.trim())
}

function lerBlocoDeCodigo(
  linhas: readonly string[],
  inicio: number,
): { readonly bloco: BlocoDeMarkdown; readonly proximo: number } {
  const abertura = (linhas[inicio] ?? '').trim()
  const linguagem = abertura.slice(3).trim().toLowerCase()
  const corpo: string[] = []
  let i = inicio + 1
  while (i < linhas.length) {
    const linha = linhas[i] ?? ''
    if (linha.trim().startsWith('```')) {
      return {
        bloco: { tipo: 'codigo', linguagem, conteudo: corpo.join('\n') },
        proximo: i + 1,
      }
    }
    corpo.push(linha)
    i += 1
  }
  return { bloco: { tipo: 'codigo', linguagem, conteudo: corpo.join('\n') }, proximo: i }
}

function lerTabela(
  linhas: readonly string[],
  inicio: number,
): { readonly bloco: BlocoDeMarkdown; readonly proximo: number } {
  const cabecalhos = dividirCelulasDeTabela(linhas[inicio] ?? '')
  const linhasDaTabela: (readonly string[])[] = []
  let i = inicio + 2
  while (i < linhas.length) {
    const linha = linhas[i] ?? ''
    if (!linha.includes('|') || linha.trim().length === 0) {
      break
    }
    linhasDaTabela.push(dividirCelulasDeTabela(linha))
    i += 1
  }
  return {
    bloco: { tipo: 'tabela', cabecalhos, linhas: linhasDaTabela },
    proximo: i,
  }
}

function lerLista(
  linhas: readonly string[],
  inicio: number,
  ordenada: boolean,
): { readonly bloco: BlocoDeMarkdown; readonly proximo: number } {
  const padrao = ordenada ? PADRAO_LISTA_ORDENADA : PADRAO_LISTA_NAO_ORDENADA
  const itens: string[] = []
  let i = inicio
  while (i < linhas.length) {
    const ocorrencia = padrao.exec(linhas[i] ?? '')
    if (!ocorrencia?.[1]) {
      break
    }
    itens.push(ocorrencia[1].trim())
    i += 1
  }
  return { bloco: { tipo: 'lista', ordenada, itens }, proximo: i }
}

function lerCitacao(
  linhas: readonly string[],
  inicio: number,
): { readonly bloco: BlocoDeMarkdown; readonly proximo: number } {
  const trecho: string[] = []
  let i = inicio
  while (i < linhas.length) {
    const linha = linhas[i] ?? ''
    if (!linha.trimStart().startsWith('>')) {
      break
    }
    trecho.push(linha.trimStart().replace(/^>\s?/, ''))
    i += 1
  }
  return { bloco: { tipo: 'citacao', linhas: trecho }, proximo: i }
}

function ehInicioDeOutroBloco(linhas: readonly string[], indice: number): boolean {
  const linha = linhas[indice] ?? ''
  const aparada = linha.trim()
  return (
    aparada.length === 0 ||
    aparada.startsWith('```') ||
    PADRAO_TITULO.test(aparada) ||
    PADRAO_SEPARADOR_HORIZONTAL.test(aparada) ||
    PADRAO_LISTA_NAO_ORDENADA.test(linha) ||
    PADRAO_LISTA_ORDENADA.test(linha) ||
    aparada.startsWith('>') ||
    ehInicioDeTabela(linhas, indice)
  )
}

function lerParagrafo(
  linhas: readonly string[],
  inicio: number,
): { readonly bloco: BlocoDeMarkdown; readonly proximo: number } {
  const partes: string[] = [linhas[inicio] ?? '']
  let i = inicio + 1
  while (i < linhas.length && !ehInicioDeOutroBloco(linhas, i)) {
    partes.push(linhas[i] ?? '')
    i += 1
  }
  return { bloco: { tipo: 'paragrafo', texto: partes.join('\n') }, proximo: i }
}

function lerProximoBloco(
  linhas: readonly string[],
  indice: number,
): { readonly bloco: BlocoDeMarkdown; readonly proximo: number } {
  const linha = linhas[indice] ?? ''
  const aparada = linha.trim()
  if (aparada.startsWith('```')) {
    return lerBlocoDeCodigo(linhas, indice)
  }
  if (PADRAO_SEPARADOR_HORIZONTAL.test(aparada)) {
    return { bloco: { tipo: 'separador' }, proximo: indice + 1 }
  }
  const titulo = PADRAO_TITULO.exec(aparada)
  if (titulo?.[1] && titulo[2]) {
    const nivel = Math.min(3, titulo[1].length) as 1 | 2 | 3
    return { bloco: { tipo: 'titulo', nivel, texto: titulo[2].trim() }, proximo: indice + 1 }
  }
  if (ehInicioDeTabela(linhas, indice)) {
    return lerTabela(linhas, indice)
  }
  if (PADRAO_LISTA_NAO_ORDENADA.test(linha)) {
    return lerLista(linhas, indice, false)
  }
  if (PADRAO_LISTA_ORDENADA.test(linha)) {
    return lerLista(linhas, indice, true)
  }
  if (aparada.startsWith('>')) {
    return lerCitacao(linhas, indice)
  }
  return lerParagrafo(linhas, indice)
}

export function analisarMarkdown(conteudo: string): readonly BlocoDeMarkdown[] {
  const linhas = conteudo.replace(/\r\n/g, '\n').split('\n')
  const blocos: BlocoDeMarkdown[] = []
  let i = 0
  while (i < linhas.length) {
    if ((linhas[i] ?? '').trim().length === 0) {
      i += 1
      continue
    }
    const { bloco, proximo } = lerProximoBloco(linhas, i)
    blocos.push(bloco)
    i = Math.max(i + 1, proximo)
  }
  return blocos
}
