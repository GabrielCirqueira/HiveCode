import type { AmbienteDaSessao } from '@/dominio/sessao/RegistroDeSessao'

export type EstadoDeProvedorNoPacote = {
  readonly provedorId: string
  readonly voltaEm?: string
  readonly teto?: number
  readonly fixo: boolean
}

export type PacoteDoRelatorio = {
  readonly ambiente: AmbienteDaSessao
  readonly configuracao: {
    readonly perfil: string
    readonly provedores: readonly Record<string, unknown>[]
    readonly hivecode: unknown
  }
  readonly estadoDoPool: readonly EstadoDeProvedorNoPacote[]
  readonly indiceDeErros: readonly number[]
  readonly aviso?: string
}

export function cortarNasPontas(texto: string, limite: number): string {
  if (texto.length <= limite) {
    return texto
  }
  const metade = Math.floor(limite / 2)
  return `${texto.slice(0, metade)}\n[CORTE]\n${texto.slice(texto.length - metade)}`
}
