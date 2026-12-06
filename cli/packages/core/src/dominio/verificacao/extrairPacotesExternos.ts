const BUILTINS_NODE = new Set([
  'assert',
  'buffer',
  'child_process',
  'cluster',
  'console',
  'crypto',
  'dgram',
  'dns',
  'events',
  'fs',
  'http',
  'http2',
  'https',
  'module',
  'net',
  'os',
  'path',
  'perf_hooks',
  'process',
  'querystring',
  'readline',
  'stream',
  'string_decoder',
  'timers',
  'tls',
  'tty',
  'url',
  'util',
  'v8',
  'vm',
  'worker_threads',
  'zlib',
])

const EXTENSOES_JS_TS = /\.(?:[cm]?[jt]sx?)$/i
const PADRAO_IMPORT =
  /(?:import\s+(?:[\s\S]*?\s+from\s+)?|export\s+[\s\S]*?\s+from\s+|require\s*\(\s*|import\s*\(\s*)['"]([^'"]+)['"]/g

export function ehArquivoJsOuTs(caminho: string): boolean {
  return EXTENSOES_JS_TS.test(caminho)
}

function normalizarNomeDoPacote(especificador: string): string | undefined {
  if (
    especificador.startsWith('.') ||
    especificador.startsWith('/') ||
    especificador.startsWith('@/') ||
    especificador.startsWith('~/') ||
    especificador.startsWith('#') ||
    especificador.startsWith('node:') ||
    especificador.startsWith('bun:') ||
    especificador === 'bun'
  ) {
    return undefined
  }
  if (especificador.startsWith('@')) {
    const partes = especificador.split('/')
    return partes.length >= 2 ? `${partes[0]}/${partes[1]}` : undefined
  }
  const nome = especificador.split('/')[0] ?? ''
  if (nome.length === 0 || BUILTINS_NODE.has(nome)) {
    return undefined
  }
  return nome
}

function correspondeAAlgumAlias(especificador: string, aliases: readonly string[]): boolean {
  for (const padrao of aliases) {
    const estrela = padrao.indexOf('*')
    if (estrela === -1) {
      if (especificador === padrao || especificador.startsWith(`${padrao}/`)) {
        return true
      }
      continue
    }
    const prefixo = padrao.slice(0, estrela)
    const sufixo = padrao.slice(estrela + 1)
    if (especificador.startsWith(prefixo) && especificador.endsWith(sufixo)) {
      return true
    }
  }
  return false
}

export function extrairPacotesExternos(
  codigo: string,
  aliases: readonly string[] = [],
): readonly string[] {
  const pacotes = new Set<string>()
  for (const correspondencia of codigo.matchAll(PADRAO_IMPORT)) {
    const especificador = correspondencia[1]
    if (!especificador || correspondeAAlgumAlias(especificador, aliases)) {
      continue
    }
    const pacote = normalizarNomeDoPacote(especificador)
    if (pacote) {
      pacotes.add(pacote)
    }
  }
  return Array.from(pacotes).sort()
}
