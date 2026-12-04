export type TipoDeTokenDeCodigo =
  | 'padrao'
  | 'palavra_chave'
  | 'string'
  | 'numero'
  | 'comentario'
  | 'tipo'

export type TokenDeCodigo = {
  readonly id: string
  readonly tipo: TipoDeTokenDeCodigo
  readonly texto: string
}

export type LinhaDeCodigoDestacada = {
  readonly id: string
  readonly numero: number
  readonly tokens: readonly TokenDeCodigo[]
}

const PALAVRAS_CHAVE = new Set([
  'async',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'default',
  'def',
  'else',
  'enum',
  'export',
  'extends',
  'false',
  'final',
  'finally',
  'fn',
  'for',
  'from',
  'func',
  'function',
  'if',
  'implements',
  'import',
  'in',
  'interface',
  'let',
  'match',
  'new',
  'null',
  'private',
  'protected',
  'public',
  'readonly',
  'return',
  'select',
  'static',
  'struct',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'type',
  'typeof',
  'undefined',
  'use',
  'var',
  'void',
  'where',
  'while',
  'yield',
])

const PADRAO_TOKEN =
  /(\/\/.*$|#.*$|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Z][A-Za-z0-9_]*\b|\b[a-z_][A-Za-z0-9_]*\b)/g

function classificarToken(trecho: string, linguagem: string): TipoDeTokenDeCodigo {
  if (trecho.startsWith('//') || (trecho.startsWith('#') && linguagem !== 'css')) {
    return 'comentario'
  }
  const primeiro = trecho[0] ?? ''
  if (primeiro === "'" || primeiro === '"' || primeiro === '`') {
    return 'string'
  }
  if (/^\d/.test(trecho)) {
    return 'numero'
  }
  if (PALAVRAS_CHAVE.has(trecho.toLowerCase())) {
    return 'palavra_chave'
  }
  if (/^[A-Z]/.test(trecho)) {
    return 'tipo'
  }
  return 'padrao'
}

export function destacarLinhaDeCodigo(linha: string, linguagem: string): readonly TokenDeCodigo[] {
  if (linha.length === 0) {
    return [{ id: 't-0', tipo: 'padrao', texto: ' ' }]
  }
  const tokens: TokenDeCodigo[] = []
  let cursor = 0
  let contador = 0
  for (const ocorrencia of linha.matchAll(PADRAO_TOKEN)) {
    const inicio = ocorrencia.index ?? 0
    if (inicio > cursor) {
      tokens.push({ id: `t-${contador}`, tipo: 'padrao', texto: linha.slice(cursor, inicio) })
      contador += 1
    }
    const texto = ocorrencia[0]
    tokens.push({ id: `t-${contador}`, tipo: classificarToken(texto, linguagem), texto })
    contador += 1
    cursor = inicio + texto.length
  }
  if (cursor < linha.length) {
    tokens.push({ id: `t-${contador}`, tipo: 'padrao', texto: linha.slice(cursor) })
  }
  return tokens
}

export function destacarBlocoDeCodigo(
  conteudo: string,
  linguagem: string,
): readonly LinhaDeCodigoDestacada[] {
  return conteudo
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((linha, indice) => ({
      id: `linha-${indice + 1}`,
      numero: indice + 1,
      tokens: destacarLinhaDeCodigo(linha, linguagem),
    }))
}
