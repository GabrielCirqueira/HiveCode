import type {
  AmbienteDoTerminal,
  CapacidadesDoTerminal,
  ModoDeCorDoTerminal,
  NomeDoTema,
} from '@tui/temas/TemaDoHivecode'

export type DimensoesIniciais = {
  readonly largura?: number
  readonly altura?: number
}

const LARGURA_PADRAO = 100
const ALTURA_PADRAO = 30

function lerTextoNormalizado(ambiente: AmbienteDoTerminal, chave: string): string {
  return (ambiente[chave] ?? '').trim().toLowerCase()
}

export function detectarModoDeCor(ambiente: AmbienteDoTerminal): ModoDeCorDoTerminal {
  if (ambiente.NO_COLOR !== undefined && ambiente.NO_COLOR.trim().length > 0) {
    return 'sem_cor'
  }
  const term = lerTextoNormalizado(ambiente, 'TERM')
  if (term === 'dumb') {
    return 'sem_cor'
  }
  const colorterm = lerTextoNormalizado(ambiente, 'COLORTERM')
  if (colorterm.includes('truecolor') || colorterm.includes('24bit')) {
    return 'truecolor'
  }
  if (term.includes('256color') || term.includes('direct')) {
    return 'ansi256'
  }
  return 'basico'
}

export function detectarSuporteUnicode(ambiente: AmbienteDoTerminal): boolean {
  const term = lerTextoNormalizado(ambiente, 'TERM')
  if (term === 'dumb' || term === 'linux') {
    return false
  }
  const utf8 = `${ambiente.LC_ALL ?? ''} ${ambiente.LC_CTYPE ?? ''} ${ambiente.LANG ?? ''}`
  if (/utf-?8/i.test(utf8)) {
    return true
  }
  return Boolean(ambiente.WT_SESSION || ambiente.TERM_PROGRAM)
}

function interpretarFundoColorfgbg(valor: string): NomeDoTema | undefined {
  const partes = valor.split(';').filter((item) => item.length > 0)
  const ultimo = partes[partes.length - 1]
  if (ultimo === undefined) {
    return undefined
  }
  const codigo = Number.parseInt(ultimo, 10)
  if (Number.isNaN(codigo)) {
    return undefined
  }
  return codigo >= 7 ? 'claro' : 'escuro'
}

export function detectarTemaSugerido(ambiente: AmbienteDoTerminal): NomeDoTema {
  const explicito = lerTextoNormalizado(ambiente, 'HIVECODE_TEMA')
  if (explicito === 'claro' || explicito === 'light') {
    return 'claro'
  }
  if (explicito === 'escuro' || explicito === 'dark') {
    return 'escuro'
  }
  const colorfgbg = ambiente.COLORFGBG
  if (colorfgbg) {
    return interpretarFundoColorfgbg(colorfgbg) ?? 'escuro'
  }
  return 'escuro'
}

export function detectarCapacidadesDoTerminal(
  ambiente: AmbienteDoTerminal,
  dimensoes: DimensoesIniciais = {},
): CapacidadesDoTerminal {
  return {
    modoDeCor: detectarModoDeCor(ambiente),
    suportaUnicode: detectarSuporteUnicode(ambiente),
    temaSugerido: detectarTemaSugerido(ambiente),
    largura: dimensoes.largura ?? LARGURA_PADRAO,
    altura: dimensoes.altura ?? ALTURA_PADRAO,
  }
}
