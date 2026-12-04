import type { TeclaDoTerminal } from '@tui/entrada/interpretarTeclaDaEntrada'

const APELIDOS_DE_MODIFICADOR: Readonly<Record<string, 'ctrl' | 'alt' | 'shift'>> = {
  ctrl: 'ctrl',
  control: 'ctrl',
  alt: 'alt',
  option: 'alt',
  meta: 'alt',
  shift: 'shift',
}

const APELIDOS_DE_TECLA: Readonly<Record<string, string>> = {
  escape: 'esc',
  return: 'enter',
  pgup: 'pageup',
  pgdn: 'pagedown',
  pgdown: 'pagedown',
  del: 'delete',
}

const TECLAS_NOMEADAS = new Set([
  'esc',
  'enter',
  'tab',
  'space',
  'up',
  'down',
  'left',
  'right',
  'home',
  'end',
  'pageup',
  'pagedown',
  'delete',
  'backspace',
  ...Array.from({ length: 12 }, (_, indice) => `f${indice + 1}`),
])

const ORDEM_DOS_MODIFICADORES = ['ctrl', 'alt', 'shift'] as const

function ehTeclaValida(tecla: string): boolean {
  return TECLAS_NOMEADAS.has(tecla) || /^[a-z0-9/\\.,;'[\]=`-]$/.test(tecla)
}

function montarCombinacao(modificadores: ReadonlySet<string>, tecla: string): string {
  const usados = ORDEM_DOS_MODIFICADORES.filter((item) => modificadores.has(item))
  return [...usados, tecla].join('+')
}

export function descreverTecla(tecla: TeclaDoTerminal): string {
  const modificadores = new Set<string>()
  if (tecla.ctrl) {
    modificadores.add('ctrl')
  }
  if (tecla.meta || tecla.option) {
    modificadores.add('alt')
  }
  if (tecla.shift) {
    modificadores.add('shift')
  }
  const nome = tecla.name.toLowerCase()
  return montarCombinacao(modificadores, APELIDOS_DE_TECLA[nome] ?? nome)
}

export function normalizarCombinacao(texto: string): string | undefined {
  const partes = texto
    .trim()
    .toLowerCase()
    .split('+')
    .map((parte) => parte.trim())
  const nomeDaTecla = partes.pop() ?? ''
  const tecla = APELIDOS_DE_TECLA[nomeDaTecla] ?? nomeDaTecla
  const modificadores = new Set<string>()
  for (const parte of partes) {
    const modificador = APELIDOS_DE_MODIFICADOR[parte]
    if (!modificador) {
      return undefined
    }
    modificadores.add(modificador)
  }
  return ehTeclaValida(tecla) ? montarCombinacao(modificadores, tecla) : undefined
}

const ROTULOS_ESPECIAIS: Readonly<Record<string, string>> = {
  esc: 'Esc',
  pageup: 'PageUp',
  pagedown: 'PageDown',
  enter: 'Enter',
  backspace: 'Backspace',
}

function formatarParte(parte: string): string {
  const especial = ROTULOS_ESPECIAIS[parte]
  if (especial) {
    return especial
  }
  return parte.length <= 1 ? parte.toUpperCase() : `${parte[0]?.toUpperCase()}${parte.slice(1)}`
}

export function formatarCombinacao(combinacao: string): string {
  return combinacao.split('+').map(formatarParte).join('+')
}
