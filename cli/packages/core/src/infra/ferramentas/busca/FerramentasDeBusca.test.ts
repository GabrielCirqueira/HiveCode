import { describe, expect, it } from 'bun:test'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import { FerramentaBuscarArquivos } from '@/infra/ferramentas/busca/FerramentaBuscarArquivos'
import { FerramentaBuscarTexto } from '@/infra/ferramentas/busca/FerramentaBuscarTexto'
import { ResolvedorDeChavesFalso } from '@/suporte-de-testes/provedores/ResolvedorDeChavesFalso'
import { SistemaDeArquivosFalso } from '@/suporte-de-testes/sistema/SistemaDeArquivosFalso'

describe('FerramentaBuscarTexto e FerramentaBuscarArquivos', () => {
  it('busca_por_regex_ordenada_ignora_gitignore_e_env_e_redige_segredos', async () => {
    const fs = new SistemaDeArquivosFalso({
      '.gitignore': 'dist/\n',
      '.env': 'TOKEN=alvo-secreto-9999\n',
      'dist/bundle.js': 'const alvo = 1\n',
      'src/b.ts': 'const alvo = "chave-oculta-1234"\n',
      'src/a.ts': 'export function alvoPrincipal() {}\n',
      'README.md': 'Alvo na documentação\n',
    })
    const ferramenta = new FerramentaBuscarTexto({
      sistemaDeArquivos: fs,
      resolvedorDeChaves: new ResolvedorDeChavesFalso({ K: 'chave-oculta-1234' }),
    })

    const resultado = await ferramenta.executar({ padrao: 'alvo', glob: '*.ts' })

    expect(resultado).toEqual({
      tipo: 'sucesso',
      saida: [
        'src/a.ts:1: export function alvoPrincipal() {}',
        'src/b.ts:1: const alvo = "[REDIGIDO]"',
      ].join('\n'),
    })

    const semDiferenciarCaixa = await ferramenta.executar({
      padrao: 'alvo',
      ignorarMaiusculas: true,
    })
    expect(semDiferenciarCaixa.tipo).toBe('sucesso')
    if (semDiferenciarCaixa.tipo === 'sucesso') {
      expect(semDiferenciarCaixa.saida).toContain('README.md:1: Alvo na documentação')
      expect(semDiferenciarCaixa.saida).not.toContain('.env')
      expect(semDiferenciarCaixa.saida).not.toContain('dist/bundle.js')
    }
  })

  it('limita_resultados_da_busca_de_texto_trata_regex_invalida_e_bloqueia_fora_da_raiz', async () => {
    const fs = new SistemaDeArquivosFalso({
      'src/a.ts': ['item 1', 'item 2', 'item 3', 'item 4'].join('\n'),
    })
    const ferramenta = new FerramentaBuscarTexto({
      sistemaDeArquivos: fs,
      limitePadraoDeResultados: 2,
    })

    const truncado = await ferramenta.executar({ padrao: 'item \\d' })
    expect(truncado.tipo).toBe('sucesso')
    if (truncado.tipo === 'sucesso') {
      expect(truncado.saida).toContain('src/a.ts:1: item 1')
      expect(truncado.saida).toContain('src/a.ts:2: item 2')
      expect(truncado.saida).not.toContain('item 3')
      expect(truncado.saida).toContain('[RESULTADOS TRUNCADOS: limite de 2 ocorrências')
    }

    const regexInvalida = await ferramenta.executar({ padrao: '[invalido' })
    expect(regexInvalida.tipo).toBe('falha_esperada')

    await expect(
      ferramenta.executar({ padrao: 'item', caminho: '../fora' }),
    ).rejects.toBeInstanceOf(ArquivoForaDoProjeto)
  })

  it('busca_arquivos_por_glob_ordenados_com_limite_e_respeito_ao_gitignore', async () => {
    const fs = new SistemaDeArquivosFalso({
      '.gitignore': 'node_modules/\n',
      'node_modules/lib/a.test.ts': '',
      'packages/core/src/b.test.ts': '',
      'packages/core/src/a.test.ts': '',
      'packages/core/src/c.test.ts': '',
      'packages/core/src/index.ts': '',
    })
    const ferramenta = new FerramentaBuscarArquivos({
      sistemaDeArquivos: fs,
      limitePadraoDeResultados: 2,
    })

    const resultado = await ferramenta.executar({ padrao: '**/*.test.ts' })
    expect(resultado.tipo).toBe('sucesso')
    if (resultado.tipo === 'sucesso') {
      expect(resultado.saida).toContain('packages/core/src/a.test.ts')
      expect(resultado.saida).toContain('packages/core/src/b.test.ts')
      expect(resultado.saida).not.toContain('node_modules')
      expect(resultado.saida).toContain('[RESULTADOS TRUNCADOS: exibidos 2 de 3 arquivos.')
    }

    await expect(
      ferramenta.executar({ padrao: '*.ts', caminho: '../fora' }),
    ).rejects.toBeInstanceOf(ArquivoForaDoProjeto)
  })
})
