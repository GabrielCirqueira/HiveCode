import type { EventoDoAgente } from '../dominio/EventoDoAgente'

export type OuvinteDeEvento = (evento: EventoDoAgente) => void

export interface BarramentoDeEventos {
  emitir(evento: EventoDoAgente): void
  inscrever(ouvinte: OuvinteDeEvento): () => void
}

