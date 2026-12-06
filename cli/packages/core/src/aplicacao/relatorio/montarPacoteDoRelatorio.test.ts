import { describe, expect, it } from 'bun:test'
import {
  montarPacoteDoRelatorio,
  prepararConteudoDoRelatorio,
} from '@/aplicacao/relatorio/montarPacoteDoRelatorio'
import { criarRegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'

const ambiente = {
  versaoDoCli: '0.2.3',
  sistema: 'linux',
  bun: '1.4.5',
  shell: 'zsh',
  projeto: { nome: 'HiveCode' },
  git: { branch: 'main', commit: 'abc1234' },
}

describe('montarPacoteDoRelatorio', () => {
  it('corta arquivo grande, lista erros e remove chaves', () => {
    const grande = 'a'.repeat(70_000)
    const registros = [
      criarRegistroDeSessao(
        { sequencia: 0, instante: '2026-01-01T00:00:00.000Z' },
        'sessao_iniciada',
        {
          ambiente,
        },
      ),
      criarRegistroDeSessao(
        { sequencia: 1, instante: '2026-01-01T00:00:01.000Z' },
        'arquivo_lido',
        {
          caminho: 'src/a.ts',
          tamanho: grande.length,
          conteudo: grande,
        },
      ),
      criarRegistroDeSessao(
        { sequencia: 2, instante: '2026-01-01T00:00:02.000Z' },
        'erro_ocorrido',
        {
          mensagem: 'falhou',
        },
      ),
    ]
    const limitado = prepararConteudoDoRelatorio(registros)
    const conteudo = JSON.stringify(limitado.registros[1])
    expect(conteudo).toContain('[CORTE]')
    expect(conteudo.length).toBeLessThan(70_000)
    const pacote = montarPacoteDoRelatorio(limitado.registros, {
      perfil: 'local',
      provedores: [{ slug: 'groq', chave: 'gsk_abcdefghijklmnopqrstuvwxyz', modelo: 'llama' }],
      hivecode: { verificacao: { quando: 'sempre' }, token: 'segredo' },
    })
    expect(pacote.ambiente.projeto.nome).toBe('HiveCode')
    expect(pacote.indiceDeErros).toEqual([2])
    expect(JSON.stringify(pacote.configuracao)).not.toContain('gsk_')
    expect(JSON.stringify(pacote.configuracao)).not.toContain('chave')
    expect(JSON.stringify(pacote.configuracao)).not.toContain('token')
  })
})
