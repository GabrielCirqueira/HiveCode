import { describe, expect, it } from 'bun:test'
import {
  carregarPromptDeSistema,
  montarPromptDeSistema,
} from '@/aplicacao/contexto/montarPromptDeSistema'
import { SistemaDeArquivosFalso } from '@/suporte-de-testes/sistema/SistemaDeArquivosFalso'

describe('montarPromptDeSistema e carregarPromptDeSistema', () => {
  it('gera_prompt_enxuto_sem_hivecode_md_quando_arquivo_nao_existe', async () => {
    const fs = new SistemaDeArquivosFalso()

    const prompt = await carregarPromptDeSistema({
      sistemaDeArquivos: fs,
      raizDoProjeto: '/meu/projeto',
    })

    expect(prompt).toContain('Hivecode')
    expect(prompt).toContain('Raiz do projeto: /meu/projeto')
    expect(prompt).not.toContain('HIVECODE.md')
  })

  it('incorpora_hivecode_md_redige_segredos_e_trunca_quando_excede_limite', async () => {
    const fs = new SistemaDeArquivosFalso({
      'HIVECODE.md': `Sempre escreva nomes em português.\nNunca use chave-vazou-1234.\n${'x'.repeat(200)}`,
    })

    const prompt = await carregarPromptDeSistema({
      sistemaDeArquivos: fs,
      limiteDeCaracteresDeInstrucoes: 100,
      segredos: ['chave-vazou-1234'],
    })

    expect(prompt).toContain('## Instruções do projeto (HIVECODE.md)')
    expect(prompt).toContain('Sempre escreva nomes em português.')
    expect(prompt).not.toContain('chave-vazou-1234')
    expect(prompt).toContain('[REDIGIDO]')
    expect(prompt).toContain('[HIVECODE.md truncado por atingir 100 caracteres]')
  })

  it('monta_prompt_puro_com_instrucoes_fornecidas', () => {
    const prompt = montarPromptDeSistema({
      instrucoesDoProjeto: 'Rode bun test ao final.',
    })

    expect(prompt).toContain('Rode bun test ao final.')
  })
})
