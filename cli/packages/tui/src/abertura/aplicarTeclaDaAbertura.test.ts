import { describe, expect, it } from 'bun:test'
import { aplicarTeclaDaAbertura, type EstadoDaAbertura } from '@tui/abertura/aplicarTeclaDaAbertura'
import type { TeclaDoTerminal } from '@tui/entrada/interpretarTeclaDaEntrada'

const base: EstadoDaAbertura = {
  titulo: 'Hivecode',
  linhas: [],
  modo: 'linha',
  prompt: 'Token',
  campo: '',
}

function tecla(parcial: Partial<TeclaDoTerminal> & Pick<TeclaDoTerminal, 'name'>): TeclaDoTerminal {
  return {
    sequence: '',
    ctrl: false,
    meta: false,
    shift: false,
    option: false,
    ...parcial,
  }
}

describe('aplicarTeclaDaAbertura', () => {
  it('monta o token e confirma com Enter', () => {
    const comLetra = aplicarTeclaDaAbertura(base, tecla({ name: 'h', sequence: 'H' }))
    expect(comLetra.tipo).toBe('estado')
    if (comLetra.tipo !== 'estado') {
      return
    }
    const enviado = aplicarTeclaDaAbertura(
      comLetra.estado,
      tecla({ name: 'return', sequence: '\r' }),
    )
    expect(enviado).toMatchObject({ tipo: 'responder', valor: 'H' })
  })

  it('trata n como recusa na confirmação', () => {
    const efeito = aplicarTeclaDaAbertura(
      { ...base, modo: 'simnao', prompt: 'Continuar?' },
      tecla({ name: 'n', sequence: 'n' }),
    )
    expect(efeito).toMatchObject({ tipo: 'responder', valor: 'n' })
  })
})
