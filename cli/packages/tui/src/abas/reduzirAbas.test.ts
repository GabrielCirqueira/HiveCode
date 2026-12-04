import { describe, expect, it } from 'bun:test'
import { criarEstadoDasAbas } from '@tui/abas/EstadoDasAbas'
import { reduzirAbas } from '@tui/abas/reduzirAbas'

describe('reduzirAbas', () => {
  it('cria_fecha_e_alterna_abas', () => {
    let estado = criarEstadoDasAbas('a1', 'Primeira')
    estado = reduzirAbas(estado, { tipo: 'Criar', id: 'a2', titulo: 'Segunda' })
    expect(estado.ordem).toEqual(['a1', 'a2'])
    expect(estado.ativaId).toBe('a2')

    estado = reduzirAbas(estado, { tipo: 'Anterior' })
    expect(estado.ativaId).toBe('a1')
    estado = reduzirAbas(estado, { tipo: 'Seguinte' })
    expect(estado.ativaId).toBe('a2')

    estado = reduzirAbas(estado, { tipo: 'DefinirTitulo', id: 'a2', titulo: 'Renomeada' })
    expect(estado.titulos.a2).toBe('Renomeada')

    estado = reduzirAbas(estado, { tipo: 'MarcarExecutando', id: 'a1' })
    expect(estado.executandoId).toBe('a1')

    estado = reduzirAbas(estado, { tipo: 'Fechar', id: 'a2' })
    expect(estado.ordem).toEqual(['a1'])
    expect(estado.ativaId).toBe('a1')
    expect(estado.executandoId).toBe('a1')

    estado = reduzirAbas(estado, {
      tipo: 'Fechar',
      id: 'a1',
      substituta: { id: 'a3', titulo: 'Nova' },
    })
    expect(estado.ordem).toEqual(['a3'])
    expect(estado.ativaId).toBe('a3')
    expect(estado.executandoId).toBeUndefined()
  })
})
