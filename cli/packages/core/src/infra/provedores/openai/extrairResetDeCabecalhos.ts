const CABECALHOS_DE_RESET = [
  'retry-after',
  'x-ratelimit-reset-requests',
  'x-ratelimit-reset-tokens',
  'x-ratelimit-reset',
] as const

const MULTIPLICADORES_EM_MS: Readonly<Record<string, number>> = {
  ms: 1,
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
}

const LIMITE_EPOCH_MILISSEGUNDOS = 1_000_000_000_000
const LIMITE_EPOCH_SEGUNDOS = 1_000_000_000
const ESPERA_MINIMA_MS = 1_000
const ESPERA_MAXIMA_MS = 24 * 60 * 60 * 1_000

function analisarDuracaoEmMs(valor: string): number | undefined {
  const partes = Array.from(valor.matchAll(/(\d+(?:\.\d+)?)(ms|s|m|h|d)/g))
  if (partes.length === 0) {
    return undefined
  }
  if (partes.map((item) => item[0]).join('') !== valor) {
    return undefined
  }
  let total = 0
  for (const parte of partes) {
    const quantidade = Number(parte[1])
    const multiplicador = parte[2] ? MULTIPLICADORES_EM_MS[parte[2]] : undefined
    if (!Number.isFinite(quantidade) || multiplicador === undefined) {
      return undefined
    }
    total += quantidade * multiplicador
  }
  return Math.ceil(total)
}

function normalizarTimestampNumerico(numero: number, agoraEmMs: number): number {
  if (numero >= LIMITE_EPOCH_MILISSEGUNDOS) {
    return Math.ceil(numero)
  }
  if (numero >= LIMITE_EPOCH_SEGUNDOS) {
    return Math.ceil(numero * 1_000)
  }
  return agoraEmMs + Math.ceil(numero * 1_000)
}

function limitarEspera(candidatoMs: number, agoraEmMs: number): number | undefined {
  if (!Number.isFinite(candidatoMs)) {
    return undefined
  }
  const delta = candidatoMs - agoraEmMs
  const limitado = Math.max(ESPERA_MINIMA_MS, Math.min(ESPERA_MAXIMA_MS, delta))
  return agoraEmMs + limitado
}

function interpretarValorDeReset(valor: string, agoraEmMs: number): number | undefined {
  const limpo = valor.trim()
  if (limpo.length === 0) {
    return undefined
  }
  const numero = Number(limpo)
  if (Number.isFinite(numero) && numero >= 0) {
    return limitarEspera(normalizarTimestampNumerico(numero, agoraEmMs), agoraEmMs)
  }
  const duracaoMs = analisarDuracaoEmMs(limpo.toLowerCase())
  if (duracaoMs !== undefined) {
    return limitarEspera(agoraEmMs + duracaoMs, agoraEmMs)
  }
  const dataMs = Date.parse(limpo)
  return Number.isNaN(dataMs) ? undefined : limitarEspera(dataMs, agoraEmMs)
}

export function extrairResetDeCabecalhos(
  cabecalhos: Headers,
  agoraEmMs: number,
): string | undefined {
  let maiorResetMs: number | undefined
  for (const nome of CABECALHOS_DE_RESET) {
    const bruto = cabecalhos.get(nome)
    if (!bruto) {
      continue
    }
    const candidato = interpretarValorDeReset(bruto, agoraEmMs)
    if (candidato === undefined) {
      continue
    }
    if (maiorResetMs === undefined || candidato > maiorResetMs) {
      maiorResetMs = candidato
    }
  }
  return maiorResetMs !== undefined ? new Date(maiorResetMs).toISOString() : undefined
}
