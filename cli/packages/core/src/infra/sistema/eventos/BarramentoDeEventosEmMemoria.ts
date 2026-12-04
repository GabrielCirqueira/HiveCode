import type { EventoDoAgente } from '../../../dominio/eventos/EventoDoAgente'
import { ocultarSegredosEmEvento } from '../../../dominio/seguranca/ocultarSegredosEmEstruturas'
import type {
  BarramentoDeEventos,
  OuvinteDeEvento,
} from '../../../portas/observabilidade/BarramentoDeEventos'
import type { ResolvedorDeChaves } from '../../../portas/provedores/ResolvedorDeChaves'

export type OpcoesDoBarramentoDeEventos = {
  readonly resolvedorDeChaves?: ResolvedorDeChaves
  readonly aoFalharOuvinte?: (erro: unknown) => void
}

export class BarramentoDeEventosEmMemoria implements BarramentoDeEventos {
  private readonly ouvintes = new Set<OuvinteDeEvento>()
  private readonly resolvedorDeChaves: ResolvedorDeChaves | undefined
  private readonly aoFalharOuvinte: ((erro: unknown) => void) | undefined

  constructor(opcoes: OpcoesDoBarramentoDeEventos = {}) {
    this.resolvedorDeChaves = opcoes.resolvedorDeChaves
    this.aoFalharOuvinte = opcoes.aoFalharOuvinte
  }

  emitir(evento: EventoDoAgente): void {
    const segredos = this.resolvedorDeChaves?.listarSegredosConhecidos() ?? []
    const eventoSeguro = ocultarSegredosEmEvento(evento, segredos)
    for (const ouvinte of Array.from(this.ouvintes)) {
      try {
        ouvinte(eventoSeguro)
      } catch (erro) {
        this.aoFalharOuvinte?.(erro)
      }
    }
  }

  inscrever(ouvinte: OuvinteDeEvento): () => void {
    this.ouvintes.add(ouvinte)
    return () => {
      this.ouvintes.delete(ouvinte)
    }
  }

  quantidadeDeOuvintes(): number {
    return this.ouvintes.size
  }
}
