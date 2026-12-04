import { describe, expect, it } from 'bun:test'
import { RepositorioDeEstadoEmMemoria } from '@/infra/provedores/estado/RepositorioDeEstadoEmMemoria'

describe('RepositorioDeEstadoEmMemoria', () => {
  it('armazena_lista_e_restaura_estado_disponivel_dos_provedores', async () => {
    const repositorio = new RepositorioDeEstadoEmMemoria()

    expect(await repositorio.obter('groq')).toEqual({ situacao: 'disponivel' })

    await repositorio.salvar('groq', {
      situacao: 'em_espera',
      resetEmUtc: '2026-01-01T12:05:00.000Z',
      motivo: 'limite 429',
    })
    expect(await repositorio.obter('groq')).toEqual({
      situacao: 'em_espera',
      resetEmUtc: '2026-01-01T12:05:00.000Z',
      motivo: 'limite 429',
    })
    expect((await repositorio.listarTodos()).size).toBe(1)

    await repositorio.salvar('groq', { situacao: 'disponivel' })
    expect(await repositorio.obter('groq')).toEqual({ situacao: 'disponivel' })
    expect((await repositorio.listarTodos()).size).toBe(0)
  })
})
