import { describe, expect, it } from 'bun:test'
import {
  gerarAlteracaoVisualDeArquivo,
  inferirTipoDeArquivo,
  resumirArquivosAlterados,
} from '@tui/diff/gerarDiffDeArquivo'

describe('gerarAlteracaoVisualDeArquivo e resumirArquivosAlterados', () => {
  it('gera_patch_unificado_valido_com_contagem_de_linhas_e_tipo_do_arquivo', () => {
    const alteracao = gerarAlteracaoVisualDeArquivo({
      caminho: 'src/soma.ts',
      conteudoAnterior: 'export function soma(a: number, b: number) {\n  return a - b\n}\n',
      conteudoNovo: 'export function soma(a: number, b: number) {\n  return a + b\n}\n',
      criado: false,
    })

    expect(alteracao.filetype).toBe('typescript')
    expect(alteracao.linhasAdicionadas).toBe(1)
    expect(alteracao.linhasRemovidas).toBe(1)
    expect(alteracao.patchUnificado).toContain('--- a/src/soma.ts')
    expect(alteracao.patchUnificado).toContain('+++ b/src/soma.ts')
    expect(alteracao.patchUnificado).toContain('-  return a - b')
    expect(alteracao.patchUnificado).toContain('+  return a + b')
  })

  it('agrega_resumo_de_multiplos_arquivos_alterados_e_criados', () => {
    const primeira = gerarAlteracaoVisualDeArquivo({
      caminho: 'src/a.ts',
      conteudoAnterior: 'const x = 1\n',
      conteudoNovo: 'const x = 2\nconst y = 3\n',
      criado: false,
    })
    const segunda = gerarAlteracaoVisualDeArquivo({
      caminho: 'src/a.ts',
      conteudoAnterior: 'const x = 2\nconst y = 3\n',
      conteudoNovo: 'const x = 2\nconst y = 4\n',
      criado: false,
    })
    const criado = gerarAlteracaoVisualDeArquivo({
      caminho: 'README.md',
      conteudoAnterior: '',
      conteudoNovo: '# Hivecode\n',
      criado: true,
    })

    const resumo = resumirArquivosAlterados([primeira, segunda, criado])
    expect(resumo.totalDeArquivos).toBe(2)
    expect(resumo.totalAdicionadas).toBe(4)
    expect(resumo.totalRemovidas).toBe(2)
    expect(inferirTipoDeArquivo('README.md')).toBe('markdown')
    expect(inferirTipoDeArquivo('Makefile')).toBeUndefined()
  })
})
