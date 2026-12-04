import { describe, expect, it } from 'bun:test'
import { criarSugestorDeArquivosDoProjeto } from '@executavel/composicao/sugerirArquivosDoProjeto'
import type { SistemaDeArquivos } from '@hivecode/core'

describe('criarSugestorDeArquivosDoProjeto', () => {
  it('filtra_caminhos_ignorados_e_consulta', async () => {
    const sistema: SistemaDeArquivos = {
      lerTexto: async () => '',
      escreverTexto: async () => undefined,
      remover: async () => undefined,
      existe: async () => true,
      listar: async () => [
        'src/app.ts',
        'src/entrada.ts',
        'node_modules/pkg/index.js',
        '.env',
        'README.md',
      ],
    }
    const sugerir = criarSugestorDeArquivosDoProjeto(sistema)
    expect(await sugerir('entrada')).toEqual(['src/entrada.ts'])
    expect(await sugerir('')).toEqual(['src/app.ts', 'src/entrada.ts', 'README.md'])
  })
})
