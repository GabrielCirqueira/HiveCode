import type { EventoDoAgente } from '../../dominio/eventos/EventoDoAgente'
import type {
  BarramentoDeEventos,
  OuvinteDeEvento,
} from '../../portas/observabilidade/BarramentoDeEventos'

export class BarramentoDeEventosFalso implements BarramentoDeEventos {
  readonly eventosEmitidos: EventoDoAgente[] = []
  private readonly ouvintes = new Set<OuvinteDeEvento>()

  emitir(evento: EventoDoAgente): void {
    this.eventosEmitidos.push(evento)
    for (const ouvinte of this.ouvintes) {
      ouvinte(evento)
    }
  }

  inscrever(ouvinte: OuvinteDeEvento): () => void {
    this.ouvintes.add(ouvinte)
    return () => {
      this.ouvintes.delete(ouvinte)
    }
  }
}
