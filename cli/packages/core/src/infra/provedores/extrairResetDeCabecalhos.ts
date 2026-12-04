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

const LIMITE_EPOCH_SEGUNDOS = 1_000_000_000

function analisarDuracaoEmMs(valor: string): number | undefined {
  const partes = Array.from(valor.matchAll(/(\d+(?:\.\d+)?)(ms|s|m|h|d)/g))
  if (partes.length === 0) {
    return undefined
  }
  const reconstruido = partes.map((item) => item[0]).join('')
  if (reconstruido !== valor) {
    return undefined
  }
  let total = 0
  for (const parte of partes) {
    const quantidade = Number(parte[1])
    const unidade = parte[2]
    const multiplicador = unidade ? MULTIPLICADORES_EM_MS[unidade] : undefined
    if (!Number.isFinite(quantidade) || multiplicador === undefined) {
      return undefined
    }
    total += quantidade * multiplicador
  }
  return Math.ceil(total)
}

function interpretarValorDeReset(valor: string, agoraEmMs: number): number | undefined {
  const limpo = valor.trim()
  if (limpo.length === 0) {
    return undefined
  }
  const numero = Number(limpo)
  if (Number.isFinite(numero) && numero >= 0) {
    return numero >= LIMITE_EPOCH_SEGUNDOS ? numero * 1_000 : agoraEmMs + Math.ceil(numero * 1_000)
  }
  const duracaoMs = analisarDuracaoEmMs(limpo.toLowerCase())
  if (duracaoMs !== undefined) {
    return agoraEmMs + duracaoMs
  }
  const dataMs = Date.parse(limpo)
  return Number.isNaN(dataMs) ? undefined : dataMs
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

