import { ehComandoSensivel } from '@/dominio/seguranca/ehComandoSensivel'

const COMANDOS_LEITURA_SIMPLES = new Set([
  'ls',
  'pwd',
  'head',
  'tail',
  'wc',
  'cat',
  'echo',
  'printf',
  'which',
  'type',
  'stat',
  'file',
  'basename',
  'dirname',
  'realpath',
  'uname',
  'whoami',
  'id',
  'date',
  'rg',
  'grep',
  'sort',
  'uniq',
  'cut',
  'tr',
  'true',
  'false',
])

const SUBCOMANDOS_GIT_LEITURA = new Set([
  'status',
  'diff',
  'log',
  'show',
  'rev-parse',
  'ls-files',
  'describe',
  'remote',
])

const PADRAO_PERIGOSO = /(?:>>?|\$\(|`|<[()]|>[()]|\r|\n|(?<!&)&(?!&))/

function larguraSeparador(comando: string, indice: number): number {
  const ch = comando[indice] ?? ''
  const proximo = comando[indice + 1] ?? ''
  if (ch === ';') return 1
  if (ch === '|') return proximo === '|' ? 2 : 1
  if (ch === '&' && proximo === '&') return 2
  return 0
}

function alternarAspas(
  aspas: "'" | '"' | undefined,
  ch: string,
  escapado: boolean,
): "'" | '"' | undefined {
  if (aspas) return ch === aspas && !escapado ? undefined : aspas
  return ch === "'" || ch === '"' ? ch : undefined
}

function dividirEmSegmentos(comando: string): readonly string[] | undefined {
  const segmentos: string[] = []
  let atual = ''
  let aspas: "'" | '"' | undefined
  for (let i = 0; i < comando.length; i++) {
    const ch = comando[i] ?? ''
    const sep = aspas ? 0 : larguraSeparador(comando, i)
    if (sep > 0) {
      i += sep - 1
      segmentos.push(atual.trim())
      atual = ''
      continue
    }
    aspas = alternarAspas(aspas, ch, comando[i - 1] === '\\')
    atual += ch
  }
  return aspas ? undefined : [...segmentos, atual.trim()].filter((s) => s.length > 0)
}

function ehGitSomenteLeitura(tokens: readonly string[]): boolean {
  const sub = tokens[1] ?? ''
  if (SUBCOMANDOS_GIT_LEITURA.has(sub)) return true
  if (sub !== 'branch') return false
  return !tokens.slice(2).some((arg) => /^-(?:[dDmMcC]|-delete|-move|-copy)/.test(arg))
}

const VALIDADORES_ESPECIAIS: Readonly<Record<string, (tokens: readonly string[]) => boolean>> = {
  command: (t) => t[1] === '-v' || t[1] === '-V',
  git: ehGitSomenteLeitura,
  find: (t) => !t.some((a) => a === '-delete' || a === '-exec' || a === '-execdir' || a === '-ok'),
  php: (t) => t.includes('-l'),
  tsc: (t) => t.includes('--noEmit'),
  bun: (t) => t.includes('--version') || t.includes('-v'),
  node: (t) => t.includes('--version') || t.includes('-v'),
}

function ehSegmentoSomenteLeitura(segmento: string): boolean {
  const tokens = segmento.split(/\s+/).filter((t) => t.length > 0)
  const cmd = tokens[0]
  if (!cmd) return false
  if (COMANDOS_LEITURA_SIMPLES.has(cmd)) return true
  const validador = VALIDADORES_ESPECIAIS[cmd]
  return validador ? validador(tokens) : false
}

export function ehComandoSomenteLeitura(comando: string): boolean {
  const aparado = comando.trim()
  if (aparado.length === 0 || PADRAO_PERIGOSO.test(aparado) || ehComandoSensivel(aparado)) {
    return false
  }
  const segmentos = dividirEmSegmentos(aparado)
  return Boolean(segmentos && segmentos.length > 0 && segmentos.every(ehSegmentoSomenteLeitura))
}
