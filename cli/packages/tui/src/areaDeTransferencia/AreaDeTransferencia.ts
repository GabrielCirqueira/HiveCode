export const LIMITE_OSC52_BYTES = 100 * 1024

export type ResultadoDeCopia =
  | {
      readonly sucesso: true
      readonly caracteres: number
      readonly aviso?: string
    }
  | {
      readonly sucesso: false
      readonly motivo: string
    }

export interface AreaDeTransferencia {
  copiar(texto: string): Promise<ResultadoDeCopia>
}

export function formatarFeedbackDeCopia(resultado: ResultadoDeCopia): string {
  if (!resultado.sucesso) {
    return `Não foi possível copiar: ${resultado.motivo}`
  }
  const base = `Copiado ✓ (${resultado.caracteres} caracteres)`
  return resultado.aviso ? `${base} · ${resultado.aviso}` : base
}
