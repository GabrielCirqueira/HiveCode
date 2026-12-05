import type {
  BlocoDeMarkdown,
  ItemDeListaMarkdown,
  NivelDeTitulo,
} from '@tui/markdown/tiposDeMarkdown'

export type { BlocoDeMarkdown, ItemDeListaMarkdown, NivelDeTitulo }

const PADRAO_TITULO = /^(#{1,6})\s+(.+)$/
const PADRAO_LISTA_NAO_ORDENADA = /^(\s*)[-*+]\s+(.+)$/
const PADRAO_LISTA_ORDENADA = /^(\s*)(\d+)\.\s+(.+)$/
const PADRAO_TAREFA = /^\[([ xX])\]\s+(.+)$/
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

function lerBlocoDeCodigo(linhas: readonly string[], inicio: number) {
  const linguagem = (linhas[inicio] ?? '').trim().slice(3).trim().toLowerCase()
  const corpo: string[] = []
  let i = inicio + 1
  while (i < linhas.length) {
    const linha = linhas[i] ?? ''
    if (linha.trim().startsWith('```')) {
      return {
        bloco: { tipo: 'codigo', linguagem, conteudo: corpo.join('\n') } as BlocoDeMarkdown,
        proximo: i + 1,
      }
    }
    corpo.push(linha)
    i += 1
  }
  return {
    bloco: {
      tipo: 'codigo',
      linguagem,
      conteudo: corpo.join('\n'),
      incompleto: true,
    } as BlocoDeMarkdown,
    proximo: i,
  }
}

function lerTabela(linhas: readonly string[], inicio: number) {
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
    bloco: { tipo: 'tabela', cabecalhos, linhas: linhasDaTabela } as BlocoDeMarkdown,
    proximo: i,
  }
}

function extrairItemDeLista(espacos: string, bruto: string, numero?: number): ItemDeListaMarkdown {
  const nivel = Math.min(3, Math.floor(espacos.replace(/\t/g, '  ').length / 2))
  const tarefa = PADRAO_TAREFA.exec(bruto.trim())
  if (tarefa?.[1] && tarefa[2]) {
    return {
      texto: tarefa[2].trim(),
      nivel,
      ...(numero !== undefined ? { numero } : {}),
      marcada: tarefa[1].toLowerCase() === 'x',
    }
  }
  return {
    texto: bruto.trim(),
    nivel,
    ...(numero !== undefined ? { numero } : {}),
  }
}

function lerItemDeLista(linha: string, ordenada: boolean): ItemDeListaMarkdown | undefined {
  const padrao = ordenada ? PADRAO_LISTA_ORDENADA : PADRAO_LISTA_NAO_ORDENADA
  const ocorrencia = padrao.exec(linha)
  const texto = ordenada ? ocorrencia?.[3] : ocorrencia?.[2]
  if (!texto) {
    return undefined
  }
  const numero = ordenada ? Number.parseInt(ocorrencia?.[2] ?? '', 10) : undefined
  return extrairItemDeLista(ocorrencia?.[1] ?? '', texto, numero)
}

function lerLista(
  linhas: readonly string[],
  inicio: number,
  ordenada: boolean,
): { readonly bloco: BlocoDeMarkdown; readonly proximo: number } {
  const itens: ItemDeListaMarkdown[] = []
  let i = inicio
  while (i < linhas.length) {
    const item = lerItemDeLista(linhas[i] ?? '', ordenada)
    if (!item) {
      break
    }
    itens.push(item)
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
    const nivel = Math.min(6, titulo[1].length) as NivelDeTitulo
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
  try {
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
  } catch {
    return conteudo.length > 0 ? [{ tipo: 'paragrafo', texto: conteudo }] : []
  }
}
