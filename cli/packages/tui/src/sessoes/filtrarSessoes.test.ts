import { describe, expect, it } from 'bun:test'
import type { ResumoDeSessao } from '@hivecode/core'
import {
  criarEstadoDoSeletorDeSessoes,
  filtrarSessoes,
  reduzirSeletorDeSessoes,
} from '@tui/sessoes/filtrarSessoes'

describe('filtrarSessoes e reduzirSeletorDeSessoes', () => {
  const sessoes: readonly ResumoDeSessao[] = [
    {
      id: 'sess-a1',
      titulo: 'Corrigir pool',
      criadaEmUtc: '2026-01-01T10:00:00.000Z',
      atualizadaEmUtc: '2026-01-01T10:05:00.000Z',
      quantidadeDeMensagens: 6,
      diretorio: '/proj/a',
      previa: 'Ajustado fallback 400',
    },
    {
      id: 'sess-b2',
      titulo: 'Outro projeto',
      criadaEmUtc: '2026-01-01T09:00:00.000Z',
      atualizadaEmUtc: '2026-01-01T09:05:00.000Z',
      quantidadeDeMensagens: 2,
      diretorio: '/proj/b',
      previa: 'Ajuste CSS',
    },
  ]

  it('filtra_por_diretorio_titulo_e_conteudo_da_previa', () => {
    const local = filtrarSessoes(sessoes, {
      consulta: '',
      somenteDiretorioAtual: true,
      diretorioAtual: '/proj/a',
    })
    expect(local.map((s) => s.id)).toEqual(['sess-a1'])

    const todas = filtrarSessoes(sessoes, {
      consulta: 'css',
      somenteDiretorioAtual: false,
      diretorioAtual: '/proj/a',
    })
    expect(todas.map((s) => s.id)).toEqual(['sess-b2'])

    let estado = criarEstadoDoSeletorDeSessoes()
    estado = reduzirSeletorDeSessoes(estado, { tipo: 'Digitar', texto: 'pool' })
    estado = reduzirSeletorDeSessoes(estado, { tipo: 'AlternarEscopoDiretorio' })
    expect(estado.consulta).toBe('pool')
    expect(estado.somenteDiretorioAtual).toBe(false)
  })
})
