import { describe, expect, it } from 'bun:test'
import { calcularDiferencaPorPalavras } from '@tui/diff/calcularTrechosDeDiff'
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

  it('gera_trecho_de_3_linhas_de_contexto_em_arquivo_de_700_linhas_com_bom_desempenho', () => {
    const linhasBase = Array.from({ length: 700 }, (_, i) => `const linha_${i + 1} = ${i + 1}`)
    const linhasAlteradas = [...linhasBase]
    linhasAlteradas[349] = 'const linha_350 = 999'

    const inicio = performance.now()
    const alteracao = gerarAlteracaoVisualDeArquivo({
      caminho: 'web/features/home/Home.tsx',
      conteudoAnterior: `${linhasBase.join('\n')}\n`,
      conteudoNovo: `${linhasAlteradas.join('\n')}\n`,
      criado: false,
    })
    const duracaoMs = performance.now() - inicio

    expect(duracaoMs).toBeLessThan(200)
    expect(alteracao.linhasAdicionadas).toBe(1)
    expect(alteracao.linhasRemovidas).toBe(1)
    expect(alteracao.linhasOcultasTotais).toBe(693)
    const trechos = alteracao.segmentos.filter((s) => s.tipo === 'trecho')
    expect(trechos).toHaveLength(1)
    expect(alteracao.patchUnificado).toContain('@@ -347,7 +347,7 @@')
    expect(alteracao.patchUnificado).not.toContain('const linha_1 = 1')
  })

  it('mescla_trechos_proximos_separa_distantes_limita_criacao_e_redige_segredos', () => {
    const base = Array.from({ length: 40 }, (_, i) => `L${i + 1}`)
    const proximas = [...base]
    proximas[10] = 'L11_mod'
    proximas[14] = 'L15_mod'
    const mesclado = gerarAlteracaoVisualDeArquivo({
      caminho: 'a.ts',
      conteudoAnterior: base.join('\n'),
      conteudoNovo: proximas.join('\n'),
      criado: false,
    })
    expect(mesclado.segmentos.filter((s) => s.tipo === 'trecho')).toHaveLength(1)

    const distantes = [...base]
    distantes[2] = 'L3_mod'
    distantes[30] = 'L31_mod'
    const separado = gerarAlteracaoVisualDeArquivo({
      caminho: 'b.ts',
      conteudoAnterior: base.join('\n'),
      conteudoNovo: distantes.join('\n'),
      criado: false,
    })
    expect(separado.segmentos.filter((s) => s.tipo === 'trecho')).toHaveLength(2)

    const criadoGrande = gerarAlteracaoVisualDeArquivo({
      caminho: 'novo.ts',
      conteudoAnterior: '',
      conteudoNovo: Array.from({ length: 60 }, (_, i) => `export const v${i} = ${i}`).join('\n'),
      criado: true,
    })
    expect(criadoGrande.linhasAdicionadas).toBe(60)
    expect(criadoGrande.linhasOcultasTotais).toBe(20)

    const removido = gerarAlteracaoVisualDeArquivo({
      caminho: 'apagado.ts',
      conteudoAnterior: 'const segredo = "SEGREDO_123"\n',
      conteudoNovo: '',
      criado: false,
      segredos: ['SEGREDO_123'],
    })
    expect(removido.removido).toBe(true)
    expect(removido.patchUnificado).not.toContain('SEGREDO_123')

    const palavras = calcularDiferencaPorPalavras('const taxa = 10', 'const taxa = 15')
    expect(palavras.removida.some((p) => p.alterado && p.texto === '10')).toBe(true)
    expect(palavras.adicionada.some((p) => p.alterado && p.texto === '15')).toBe(true)
  })
})
