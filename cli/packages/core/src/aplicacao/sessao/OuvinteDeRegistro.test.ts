import { describe, expect, it } from 'bun:test'
import { OuvinteDeRegistro } from '@/aplicacao/sessao/OuvinteDeRegistro'
import { criarRegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'
import { BarramentoDeEventosEmMemoria } from '@/infra/sistema/eventos/BarramentoDeEventosEmMemoria'
import { RepositorioDeJournalFalso } from '@/suporte-de-testes/sessao/RepositorioDeJournalFalso'

describe('OuvinteDeRegistro', () => {
  it('grava_evento_em_fila_e_avisa_falha_uma_unica_vez', async () => {
    const repo = new RepositorioDeJournalFalso()
    const avisos: string[] = []
    const ouvinte = new OuvinteDeRegistro(
      's1',
      repo,
      (mensagem) => avisos.push(mensagem),
      () => {
        return '2026-12-06T18:00:00.000Z'
      },
    )
    const barramento = new BarramentoDeEventosEmMemoria()
    ouvinte.inscrever(barramento)
    barramento.emitir({ tipo: 'ErroOcorrido', mensagem: 'caiu' })
    barramento.emitir({ tipo: 'TextoRecebido', trecho: 'parcial' })
    await new Promise((resolver) => setTimeout(resolver, 10))
    expect(repo.gravados).toHaveLength(1)
    expect(repo.gravados[0]?.registro.tipo).toBe('erro_ocorrido')

    repo.falhar = true
    ouvinte.registrar(
      criarRegistroDeSessao({ sequencia: 2, instante: 't' }, 'erro_ocorrido', {
        mensagem: 'de novo',
      }),
    )
    ouvinte.registrar(
      criarRegistroDeSessao({ sequencia: 3, instante: 't' }, 'erro_ocorrido', {
        mensagem: 'outra',
      }),
    )
    await new Promise((resolver) => setTimeout(resolver, 10))
    expect(avisos).toEqual(['Não foi possível gravar o journal da sessão. O trabalho continua.'])
  })
})
