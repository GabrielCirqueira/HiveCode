import type { Relogio } from '../../portas/sistema/Relogio'

const DATA_INICIAL_PADRAO_MS = Date.UTC(2026, 0, 1, 0, 0, 0)

export class RelogioFalso implements Relogio {
  private instanteEmMs: number

  constructor(instanteInicial: Date | number = DATA_INICIAL_PADRAO_MS) {
    this.instanteEmMs =
      instanteInicial instanceof Date ? instanteInicial.getTime() : instanteInicial
  }

  avancarMilissegundos(milissegundos: number): void {
    this.instanteEmMs += milissegundos
  }

  definir(novaData: Date | number): void {
    this.instanteEmMs = novaData instanceof Date ? novaData.getTime() : novaData
  }

  agora(): Date {
    return new Date(this.instanteEmMs)
  }

  agoraEmMilissegundos(): number {
    return this.instanteEmMs
  }

  agoraEmIsoUtc(): string {
    return new Date(this.instanteEmMs).toISOString()
  }
}
