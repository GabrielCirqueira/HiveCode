import { describe, expect, it } from 'bun:test'
import { SessaoAtiva } from '@/aplicacao/agente/SessaoAtiva'
import type { Sessao } from '@/dominio/conversa/Sessao'
import type { RepositorioDeSessao } from '@/portas/agente/RepositorioDeSessao'
import { RelogioFalso } from '@/suporte-de-testes/sistema/RelogioFalso'

describe('SessaoAtiva salvamento contínuo', () => {
  it('salva_cada_mensagem_em_fila_na_ordem_e_avisa_erro_uma_unica_vez', async () => {
    const salvas: Sessao[] = []
    let falhar = false
    const repositorio: RepositorioDeSessao = {
      async salvar(sessao) {
        if (falhar) {
          throw new Error('disco cheio')
        }
        salvas.push(sessao)
      },
      async buscarPorId() {
        return undefined
      },
      async listar() {
        return []
      },
      async remover() {},
    }

    const sessaoAtiva = new SessaoAtiva(
      repositorio,
      new RelogioFalso(new Date('2026-01-01T00:00:00.000Z')),
    )
    let sessao = sessaoAtiva.criarNova('s-1')
    sessao = sessaoAtiva.registrarHistoricoEmFila(sessao, [{ papel: 'usuario', conteudo: 'oi' }])
    sessao = sessaoAtiva.registrarHistoricoEmFila(sessao, [
      { papel: 'usuario', conteudo: 'oi' },
      { papel: 'assistente', conteudo: 'olá' },
    ])
    await sessaoAtiva.aguardarSalvamentosPendentes()

    expect(salvas).toHaveLength(2)
    expect(salvas[0]?.mensagens).toHaveLength(1)
    expect(salvas[1]?.mensagens).toHaveLength(2)

    falhar = true
    let avisos = 0
    sessaoAtiva.registrarHistoricoEmFila(sessao, [{ papel: 'usuario', conteudo: 'a' }], () => {
      avisos += 1
    })
    sessaoAtiva.registrarHistoricoEmFila(sessao, [{ papel: 'usuario', conteudo: 'b' }], () => {
      avisos += 1
    })
    await sessaoAtiva.aguardarSalvamentosPendentes()
    expect(avisos).toBe(1)
  })
})
