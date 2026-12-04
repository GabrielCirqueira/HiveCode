import { describe, expect, it } from 'bun:test'
import { HistoricoDeAlteracoes } from '@/aplicacao/agente/HistoricoDeAlteracoes'
import { RelogioFalso } from '@/suporte-de-testes/sistema/RelogioFalso'
import { SistemaDeArquivosFalso } from '@/suporte-de-testes/sistema/SistemaDeArquivosFalso'

describe('HistoricoDeAlteracoes', () => {
  it('desfaz_ultima_alteracao_restaurando_existente_e_removendo_arquivo_criado', async () => {
    const fs = new SistemaDeArquivosFalso({ 'src/a.ts': 'versao-1' })
    const historico = new HistoricoDeAlteracoes(fs, new RelogioFalso())

    historico.registrar('sessao-1', 'src/a.ts', { existia: true, conteudo: 'versao-1' })
    await fs.escreverTexto('src/a.ts', 'versao-2')

    historico.registrar('sessao-1', 'src/novo.ts', { existia: false })
    await fs.escreverTexto('src/novo.ts', 'conteudo-novo')

    expect(historico.listar('sessao-1')).toHaveLength(2)
    expect(historico.listar('sessao-2')).toHaveLength(0)

    const primeiroDesfazer = await historico.desfazerUltima('sessao-1')
    expect(primeiroDesfazer).toEqual({ tipo: 'desfeito', caminho: 'src/novo.ts', acao: 'removido' })
    expect(await fs.existe('src/novo.ts')).toBe(false)

    const segundoDesfazer = await historico.desfazerUltima('sessao-1')
    expect(segundoDesfazer).toEqual({ tipo: 'desfeito', caminho: 'src/a.ts', acao: 'restaurado' })
    expect(await fs.lerTexto('src/a.ts')).toBe('versao-1')

    expect(await historico.desfazerUltima('sessao-1')).toEqual({ tipo: 'nada_a_desfazer' })
  })

  it('reverte_todas_as_alteracoes_da_sessao_em_ordem_inversa', async () => {
    const fs = new SistemaDeArquivosFalso({ 'src/a.ts': 'v0' })
    const historico = new HistoricoDeAlteracoes(fs, new RelogioFalso())

    historico.registrar('s1', 'src/a.ts', { existia: true, conteudo: 'v0' })
    await fs.escreverTexto('src/a.ts', 'v1')
    historico.registrar('s1', 'src/a.ts', { existia: true, conteudo: 'v1' })
    await fs.escreverTexto('src/a.ts', 'v2')

    const revertidos = await historico.desfazerTodas('s1')

    expect(revertidos).toHaveLength(2)
    expect(await fs.lerTexto('src/a.ts')).toBe('v0')
    expect(historico.listar('s1')).toHaveLength(0)
  })
})
