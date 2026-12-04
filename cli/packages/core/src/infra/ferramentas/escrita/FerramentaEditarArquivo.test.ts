import { describe, expect, it } from 'bun:test'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import { FerramentaEditarArquivo } from '@/infra/ferramentas/escrita/FerramentaEditarArquivo'
import { FerramentaLerArquivo } from '@/infra/ferramentas/leitura/FerramentaLerArquivo'
import { RastreadorDeArquivosLidos } from '@/infra/ferramentas/leitura/RastreadorDeArquivosLidos'
import { SistemaDeArquivosFalso } from '@/suporte-de-testes/sistema/SistemaDeArquivosFalso'

describe('FerramentaEditarArquivo', () => {
  it('exige_leitura_previa_e_substitui_ocorrencia_unica_preservando_cifrao_literal', async () => {
    const fs = new SistemaDeArquivosFalso({
      'src/app.ts': 'export const preco = "10"\nexport const moeda = "BRL"\n',
    })
    const rastreador = new RastreadorDeArquivosLidos()
    const snapshots: Array<{ caminho: string; anterior: string }> = []
    const leitor = new FerramentaLerArquivo({
      sistemaDeArquivos: fs,
      aoLerArquivo: (caminho) => rastreador.registrarLeitura(caminho),
    })
    const editor = new FerramentaEditarArquivo({
      sistemaDeArquivos: fs,
      foiLidoNaSessao: (caminho) => rastreador.foiLido(caminho),
      aoAntesDeAlterar: (caminho, anterior) => {
        snapshots.push({ caminho, anterior })
      },
    })

    const semLerAntes = await editor.executar({
      caminho: 'src/app.ts',
      textoAntigo: 'export const preco = "10"',
      textoNovo: 'export const preco = "$& $$ 20"',
    })
    expect(semLerAntes.tipo).toBe('falha_esperada')
    if (semLerAntes.tipo === 'falha_esperada') {
      expect(semLerAntes.motivo).toContain('lerArquivo')
    }

    await leitor.executar({ caminho: './src/app.ts' })

    const sucesso = await editor.executar({
      caminho: 'src/app.ts',
      textoAntigo: 'export const preco = "10"',
      textoNovo: 'export const preco = "$& $$ 20"',
    })
    expect(sucesso.tipo).toBe('sucesso')
    expect(await fs.lerTexto('src/app.ts')).toBe(
      'export const preco = "$& $$ 20"\nexport const moeda = "BRL"\n',
    )
    expect(snapshots).toEqual([
      {
        caminho: 'src/app.ts',
        anterior: 'export const preco = "10"\nexport const moeda = "BRL"\n',
      },
    ])
  })

  it('retorna_falha_esperada_clara_para_zero_ou_varias_ocorrencias', async () => {
    const fs = new SistemaDeArquivosFalso({
      'src/lista.ts': 'const x = 1\nconst x = 1\nconst x = 1\n',
    })
    const editor = new FerramentaEditarArquivo({
      sistemaDeArquivos: fs,
      foiLidoNaSessao: () => true,
    })

    const nenhuma = await editor.executar({
      caminho: 'src/lista.ts',
      textoAntigo: 'const y = 2',
      textoNovo: 'const y = 3',
    })
    expect(nenhuma.tipo).toBe('falha_esperada')
    if (nenhuma.tipo === 'falha_esperada') {
      expect(nenhuma.motivo).toContain('não encontrado')
      expect(nenhuma.motivo).toContain('lerArquivo')
    }

    const varias = await editor.executar({
      caminho: 'src/lista.ts',
      textoAntigo: 'const x = 1',
      textoNovo: 'const x = 2',
    })
    expect(varias.tipo).toBe('falha_esperada')
    if (varias.tipo === 'falha_esperada') {
      expect(varias.motivo).toContain('3 vezes')
      expect(varias.motivo).toContain('contexto')
    }
  })

  it('lanca_erro_para_caminho_fora_do_projeto_e_bloqueia_env', async () => {
    const fs = new SistemaDeArquivosFalso({
      '.env': 'CHAVE=123',
    })
    const editor = new FerramentaEditarArquivo({
      sistemaDeArquivos: fs,
      foiLidoNaSessao: () => true,
    })

    await expect(
      editor.executar({
        caminho: '../fora.ts',
        textoAntigo: 'a',
        textoNovo: 'b',
      }),
    ).rejects.toBeInstanceOf(ArquivoForaDoProjeto)

    const envBloqueado = await editor.executar({
      caminho: '.env',
      textoAntigo: 'CHAVE=123',
      textoNovo: 'CHAVE=456',
    })
    expect(envBloqueado.tipo).toBe('falha_esperada')

    const semMudanca = await editor.executar({
      caminho: 'src/a.ts',
      textoAntigo: 'igual',
      textoNovo: 'igual',
    })
    expect(semMudanca.tipo).toBe('falha_esperada')
  })
})
