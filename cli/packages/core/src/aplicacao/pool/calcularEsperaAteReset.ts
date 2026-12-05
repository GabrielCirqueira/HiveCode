import type { EstadoDoProvedor } from '@/dominio/provedores/EstadoDoProvedor'

const COOLDOWN_PADRAO_EM_MS = 60_000
const COOLDOWN_FALHA_TEMPORARIA_EM_MS = 15_000
export const COOLDOWN_ERRO_DE_PROVEDOR_EM_MS = 600_000

export function calcularResetEmUtcParaLimite(
  agoraEmMs: number,
  resetInformadoEmUtc?: string,
): string {
  if (resetInformadoEmUtc !== undefined) {
    const instante = Date.parse(resetInformadoEmUtc)
    if (!Number.isNaN(instante) && instante > agoraEmMs) {
      return new Date(instante).toISOString()
    }
  }
  return new Date(agoraEmMs + COOLDOWN_PADRAO_EM_MS).toISOString()
}

export function calcularResetParaFalhaTemporaria(agoraEmMs: number): string {
  return new Date(agoraEmMs + COOLDOWN_FALHA_TEMPORARIA_EM_MS).toISOString()
}

export function calcularResetParaErroDeProvedor(
  agoraEmMs: number,
  esperaEmMs = COOLDOWN_ERRO_DE_PROVEDOR_EM_MS,
): string {
  return new Date(agoraEmMs + Math.max(1_000, esperaEmMs)).toISOString()
}

export function ehEsperaExpirada(estado: EstadoDoProvedor, agoraEmMs: number): boolean {
  if (estado.situacao !== 'em_espera') {
    return false
  }
  const instante = Date.parse(estado.resetEmUtc)
  return Number.isNaN(instante) || instante <= agoraEmMs
}

export function encontrarProximoResetMaisCedo(
  estados: readonly EstadoDoProvedor[],
  agoraEmMs: number,
): string | undefined {
  let menorInstante: number | undefined
  for (const estado of estados) {
    if (estado.situacao !== 'em_espera') {
      continue
    }
    const instante = Date.parse(estado.resetEmUtc)
    if (Number.isNaN(instante) || instante <= agoraEmMs) {
      continue
    }
    if (menorInstante === undefined || instante < menorInstante) {
      menorInstante = instante
    }
  }
  return menorInstante !== undefined ? new Date(menorInstante).toISOString() : undefined
}
