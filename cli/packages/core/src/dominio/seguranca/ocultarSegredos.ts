const MARCADOR_REDIGIDO = '[REDIGIDO]'
const TAMANHO_MINIMO_DE_SEGREDO = 4

const PADROES_DE_SEGREDO: readonly RegExp[] = [
  /\b(Bearer\s+)[^\s"'`]+/gi,
  /\b(sk-or-v1-[A-Za-z0-9_-]{8,})\b/g,
  /\b(sk-[A-Za-z0-9_-]{8,})\b/g,
  /\b(gsk_[A-Za-z0-9_-]{8,})\b/g,
  /\b(mstrl_[A-Za-z0-9_-]{8,})\b/g,
  /\b(nvapi-[A-Za-z0-9_-]{8,})\b/g,
  /\b(AIza[A-Za-z0-9_-]{16,})\b/g,
  /\b([A-Z0-9_]*(?:CHAVE|API_KEY|KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL)[A-Z0-9_]*\s*=\s*)([^\s"'`]+)/g,
]

function expandirVariacoesDoSegredo(segredo: string): readonly string[] {
  const buf = Buffer.from(segredo, 'utf8')
  const base64 = buf.toString('base64')
  const base64SemPadding = base64.replace(/=+$/u, '')
  const hex = buf.toString('hex')
  const hexMaiusculo = hex.toUpperCase()
  const urlCodificado = encodeURIComponent(segredo)
  return [segredo, base64, base64SemPadding, hex, hexMaiusculo, urlCodificado].filter(
    (item) => item.length >= TAMANHO_MINIMO_DE_SEGREDO,
  )
}

function ordenarSegredosPorTamanho(segredos: readonly string[]): readonly string[] {
  const validos = segredos
    .map((valor) => valor.trim())
    .filter((valor) => valor.length >= TAMANHO_MINIMO_DE_SEGREDO)
    .flatMap(expandirVariacoesDoSegredo)
  return Array.from(new Set(validos)).sort((a, b) => b.length - a.length)
}

function substituirPadraoDeSegredo(texto: string, padrao: RegExp): string {
  return texto.replace(padrao, (trecho, grupoUm: string, grupoDois?: string) => {
    if (typeof grupoDois === 'string') {
      return `${grupoUm}${MARCADOR_REDIGIDO}`
    }
    if (trecho.toLowerCase().startsWith('bearer ')) {
      return `${grupoUm}${MARCADOR_REDIGIDO}`
    }
    return MARCADOR_REDIGIDO
  })
}

export function ocultarSegredos(texto: string, segredos: readonly string[]): string {
  let resultado = texto
  for (const segredo of ordenarSegredosPorTamanho(segredos)) {
    resultado = resultado.replaceAll(segredo, MARCADOR_REDIGIDO)
  }
  for (const padrao of PADROES_DE_SEGREDO) {
    resultado = substituirPadraoDeSegredo(resultado, padrao)
  }
  return resultado
}
