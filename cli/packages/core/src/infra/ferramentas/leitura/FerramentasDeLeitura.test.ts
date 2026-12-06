import { describe, expect, it } from 'bun:test'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import { FerramentaLerArquivo } from '@/infra/ferramentas/leitura/FerramentaLerArquivo'
import { FerramentaListarArquivos } from '@/infra/ferramentas/leitura/FerramentaListarArquivos'
import { ResolvedorDeChavesFalso } from '@/suporte-de-testes/provedores/ResolvedorDeChavesFalso'
import { SistemaDeArquivosFalso } from '@/suporte-de-testes/sistema/SistemaDeArquivosFalso'

describe('FerramentaLerArquivo e FerramentaListarArquivos', () => {
  it('le_faixa_de_linhas_redige_segredos_e_notifica_arquivo_lido', async () => {
    const fs = new SistemaDeArquivosFalso({
      'src/app.ts': [
        'const a = 1',
        'const chave = "minha-chave-secreta-123"',
        'const b = 2',
        'const c = 3',
      ].join('\n'),
    })
    const lidos: string[] = []
    const ferramenta = new FerramentaLerArquivo({
      sistemaDeArquivos: fs,
      resolvedorDeChaves: new ResolvedorDeChavesFalso({ API_KEY: 'minha-chave-secreta-123' }),
      aoLerArquivo: (caminho) => {
        lidos.push(caminho)
      },
    })

    const resultado = await ferramenta.executar({
      caminho: 'src/app.ts',
      linhaInicial: 2,
      linhaFinal: 3,
    })

    expect(resultado).toEqual({
      tipo: 'sucesso',
      saida: '2 | const chave = "[REDIGIDO]"\n3 | const b = 2',
    })
    expect(lidos).toEqual(['src/app.ts'])
  })

  it('trunca_saida_grande_com_aviso_explicito_ao_modelo', async () => {
    const fs = new SistemaDeArquivosFalso({
      'grande.txt': 'a'.repeat(500),
    })
    const ferramenta = new FerramentaLerArquivo({
      sistemaDeArquivos: fs,
      limiteDeSaida: 80,
    })

    const resultado = await ferramenta.executar({ caminho: 'grande.txt' })

    expect(resultado.tipo).toBe('sucesso')
    if (resultado.tipo === 'sucesso') {
      expect(resultado.saida).toContain('[SAÍDA TRUNCADA:')
    }
  })

  it('bloqueia_arquivos_env_permite_env_example_e_retorna_falha_esperada_para_ausente', async () => {
    const fs = new SistemaDeArquivosFalso({
      '.env': 'GROQ_API_KEY=segredo',
      '.env.example': 'GROQ_API_KEY=',
    })
    const ferramenta = new FerramentaLerArquivo({ sistemaDeArquivos: fs })

    expect((await ferramenta.executar({ caminho: '.env' })).tipo).toBe('falha_esperada')
    expect((await ferramenta.executar({ caminho: '.env.local' })).tipo).toBe('falha_esperada')
    expect((await ferramenta.executar({ caminho: '.env.example' })).tipo).toBe('sucesso')
    expect((await ferramenta.executar({ caminho: 'nao-existe.ts' })).tipo).toBe('falha_esperada')
    expect(
      (await ferramenta.executar({ caminho: '.env.example', linhaInicial: 5, linhaFinal: 2 })).tipo,
    ).toBe('falha_esperada')
    await expect(ferramenta.executar({ caminho: '../fora.ts' })).rejects.toBeInstanceOf(
      ArquivoForaDoProjeto,
    )
  })

  it('lista_arquivos_respeitando_gitignore_negacao_e_truncamento', async () => {
    const fs = new SistemaDeArquivosFalso({
      '.gitignore': ['node_modules/', 'dist/', '*.log', '!importante.log'].join('\n'),
      '.git/HEAD': 'ref: refs/heads/main',
      'node_modules/pkg/index.js': '',
      'dist/bundle.js': '',
      'debug.log': '',
      'importante.log': 'manter',
      'src/a.ts': '',
      'src/b.ts': '',
      'src/c.ts': '',
    })
    const ferramenta = new FerramentaListarArquivos({
      sistemaDeArquivos: fs,
      limitePadraoDeArquivos: 3,
    })

    const completo = await ferramenta.executar({ limiteDeArquivos: 20 })
    expect(completo).toEqual({
      tipo: 'sucesso',
      saida: ['.gitignore', 'importante.log', 'src/a.ts', 'src/b.ts', 'src/c.ts'].join('\n'),
    })

    const truncado = await ferramenta.executar({})
    expect(truncado.tipo).toBe('sucesso')
    if (truncado.tipo === 'sucesso') {
      expect(truncado.saida).toContain('[LISTA TRUNCADA: exibidos 3 de 5 arquivos.')
    }

    await expect(ferramenta.executar({ caminho: '../fora' })).rejects.toBeInstanceOf(
      ArquivoForaDoProjeto,
    )
  })

  it('sugere_diretorios_visiveis_antes_de_dotfiles_e_omite_dotgit_ao_falhar', async () => {
    const fs = new SistemaDeArquivosFalso({
      '.editorconfig': '',
      '.git/HEAD': 'ref: refs/heads/main',
      '.github/workflows/ci.yml': '',
      '.gitignore': '',
      '.skeleton-modules/a.txt': '',
      'cli/package.json': '{}',
      'src/index.php': '',
      'web/features/home/Home.tsx': '',
    })
    const ferramenta = new FerramentaListarArquivos({ sistemaDeArquivos: fs })

    const resultado = await ferramenta.executar({ caminho: 'assets' })

    expect(resultado.tipo).toBe('falha_esperada')
    if (resultado.tipo === 'falha_esperada') {
      expect(resultado.motivo).toContain('cli/')
      expect(resultado.motivo).toContain('src/')
      expect(resultado.motivo).toContain('web/')
      expect(resultado.motivo).not.toContain('.git/')
      expect(resultado.motivo.indexOf('web/')).toBeLessThan(
        resultado.motivo.indexOf('.editorconfig'),
      )
    }
  })
})
