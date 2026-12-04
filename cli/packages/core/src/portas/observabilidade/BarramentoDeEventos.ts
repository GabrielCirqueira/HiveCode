import type { EventoDoAgente } from '../../dominio/eventos/EventoDoAgente'

export type OuvinteDeEvento = (evento: EventoDoAgente) => void

export interface BarramentoDeEventos {
  emitir(evento: EventoDoAgente): void
  inscrever(ouvinte: OuvinteDeEvento): () => void
}
