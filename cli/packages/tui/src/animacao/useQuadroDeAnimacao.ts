import type { ModoDeAnimacoes } from '@hivecode/core'
import { obterIntervaloDeAnimacaoMs } from '@tui/animacao/quadrosDeAnimacao'
import { useCallback, useSyncExternalStore } from 'react'

type Ouvinte = () => void

class RelogioDeAnimacaoCompartilhado {
  private quadro = 0
  private temporizador: ReturnType<typeof setInterval> | undefined
  private intervaloAtualMs: number | undefined
  private readonly ouvintes = new Map<Ouvinte, number>()

  obterQuadro(): number {
    return this.quadro
  }

  inscrever(ouvinte: Ouvinte, intervaloMs: number): () => void {
    this.ouvintes.set(ouvinte, intervaloMs)
    this.reconciliarTemporizador()
    return () => {
      this.ouvintes.delete(ouvinte)
      this.reconciliarTemporizador()
    }
  }

  private reconciliarTemporizador(): void {
    if (this.ouvintes.size === 0) {
      this.parar()
      return
    }
    const menorIntervalo = Math.min(...this.ouvintes.values())
    if (this.temporizador !== undefined && this.intervaloAtualMs === menorIntervalo) {
      return
    }
    this.parar()
    this.intervaloAtualMs = menorIntervalo
    this.temporizador = setInterval(() => {
      this.quadro += 1
      for (const ouvinte of this.ouvintes.keys()) {
        ouvinte()
      }
    }, menorIntervalo)
  }

  private parar(): void {
    if (this.temporizador !== undefined) {
      clearInterval(this.temporizador)
      this.temporizador = undefined
      this.intervaloAtualMs = undefined
    }
  }
}

const relogioCompartilhado = new RelogioDeAnimacaoCompartilhado()

export function useQuadroDeAnimacao(ativo: boolean, modo: ModoDeAnimacoes): number {
  const intervaloMs = ativo ? obterIntervaloDeAnimacaoMs(modo) : undefined
  const inscrever = useCallback(
    (aoMudar: () => void) => {
      if (intervaloMs === undefined) {
        return () => {}
      }
      return relogioCompartilhado.inscrever(aoMudar, intervaloMs)
    },
    [intervaloMs],
  )
  const obterInstantaneo = useCallback(
    () => (intervaloMs === undefined ? -1 : relogioCompartilhado.obterQuadro()),
    [intervaloMs],
  )
  return useSyncExternalStore(inscrever, obterInstantaneo, obterInstantaneo)
}
