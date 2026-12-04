import { describe, expect, it } from 'bun:test'
import { SessaoAtiva } from '@/aplicacao/agente/SessaoAtiva'
import { gerarTituloDeSessao } from '@/dominio/conversa/gerarTituloDeSessao'
import { RepositorioDeSessaoFalso } from '@/suporte-de-testes/agente/RepositorioDeSessaoFalso'
import { RelogioFalso } from '@/suporte-de-testes/sistema/RelogioFalso'

describe('SessaoAtiva e gerarTituloDeSessao', () => {
  it('gera_titulo_automatico_trunca_textos_longos_e_persiste_historico', async () => {
    const relogio = new RelogioFalso(Date.UTC(2026, 0, 1, 12, 0, 0))
    const repo = new RepositorioDeSessaoFalso()
    const controle = new SessaoAtiva(repo, relogio)

    const nova = controle.criarNova('sessao-1')
    expect(nova.titulo).toBe('Nova sessão')

    relogio.avancarMilissegundos(30_000)
    const salva = await controle.registrarHistorico(nova, [
      { papel: 'sistema', conteudo: 'Sistema' },
      { papel: 'usuario', conteudo: 'Implementar suporte completo a sessões persistentes' },
      { papel: 'assistente', conteudo: 'Feito!' },
    ])

    expect(salva.titulo).toBe('Implementar suporte completo a sessões persistentes')
    expect(salva.atualizadaEmUtc).toBe('2026-01-01T12:00:30.000Z')
    expect((await controle.retomar('sessao-1'))?.mensagens).toHaveLength(3)
    expect(await controle.listar()).toHaveLength(1)

    await controle.apagar('sessao-1')
    expect(await controle.retomar('sessao-1')).toBeUndefined()
  })

  it('trunca_titulo_longo_e_usa_padrao_quando_nao_ha_mensagem_de_usuario', () => {
    expect(gerarTituloDeSessao([])).toBe('Nova sessão')
    const longo = gerarTituloDeSessao([{ papel: 'usuario', conteudo: 'a'.repeat(100) }], 20)
    expect(longo).toHaveLength(20)
    expect(longo.endsWith('…')).toBe(true)
  })
})
