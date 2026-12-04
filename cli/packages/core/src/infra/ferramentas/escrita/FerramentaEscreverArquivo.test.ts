import { describe, expect, it } from 'bun:test'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import type { EstadoAnteriorDeArquivo } from '@/dominio/ferramentas/AlteracaoDeArquivo'
import { FerramentaEscreverArquivo } from '@/infra/ferramentas/escrita/FerramentaEscreverArquivo'
import { SistemaDeArquivosFalso } from '@/suporte-de-testes/sistema/SistemaDeArquivosFalso'

describe('FerramentaEscreverArquivo', () => {
  it('cria_e_substitui_arquivos_registrando_o_estado_anterior_para_desfazer', async () => {
    const fs = new SistemaDeArquivosFalso({ 'src/existente.ts': 'antigo' })
    const registros: Array<{ caminho: string; estadoAnterior: EstadoAnteriorDeArquivo }> = []
    const escritos: string[] = []
    const ferramenta = new FerramentaEscreverArquivo({
      sistemaDeArquivos: fs,
      aoAntesDeAlterar: (caminho, estadoAnterior) => {
        registros.push({ caminho, estadoAnterior })
      },
      aoEscreverArquivo: (caminho) => {
        escritos.push(caminho)
      },
    })

    const criacao = await ferramenta.executar({ caminho: 'src/novo.ts', conteudo: 'novo' })
    expect(criacao.tipo).toBe('sucesso')
    expect(await fs.lerTexto('src/novo.ts')).toBe('novo')

    const substituicao = await ferramenta.executar({
      caminho: 'src/existente.ts',
      conteudo: 'atualizado',
    })
    expect(substituicao.tipo).toBe('sucesso')
    expect(await fs.lerTexto('src/existente.ts')).toBe('atualizado')

    expect(registros).toEqual([
      { caminho: 'src/novo.ts', estadoAnterior: { existia: false } },
      { caminho: 'src/existente.ts', estadoAnterior: { existia: true, conteudo: 'antigo' } },
    ])
    expect(escritos).toEqual(['src/novo.ts', 'src/existente.ts'])
  })

  it('bloqueia_env_e_lanca_erro_para_caminho_fora_do_projeto', async () => {
    const fs = new SistemaDeArquivosFalso()
    const ferramenta = new FerramentaEscreverArquivo({ sistemaDeArquivos: fs })

    expect((await ferramenta.executar({ caminho: '.env', conteudo: 'X=1' })).tipo).toBe(
      'falha_esperada',
    )
    await expect(
      ferramenta.executar({ caminho: '../fora.ts', conteudo: 'x' }),
    ).rejects.toBeInstanceOf(ArquivoForaDoProjeto)
  })
})
