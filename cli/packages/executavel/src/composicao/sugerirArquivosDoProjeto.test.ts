import { describe, expect, it } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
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

  it('poda_node_modules_e_vendor_em_disco_e_responde_em_menos_de_150ms', async () => {
    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-at-'))
    try {
      mkdirSync(join(pasta, 'src'), { recursive: true })
      mkdirSync(join(pasta, 'node_modules', 'pkg', 'sub'), { recursive: true })
      mkdirSync(join(pasta, 'vendor', 'lib'), { recursive: true })
      writeFileSync(join(pasta, 'src', 'index.ts'), 'export const a = 1\n')
      for (let i = 0; i < 40; i++) {
        writeFileSync(join(pasta, 'node_modules', 'pkg', 'sub', `f${i}.js`), '')
        writeFileSync(join(pasta, 'vendor', 'lib', `v${i}.php`), '')
      }
      const sistemaFalso: SistemaDeArquivos = {
        lerTexto: async () => '',
        escreverTexto: async () => undefined,
        remover: async () => undefined,
        existe: async () => true,
        listar: async () => [],
      }
      const sugerir = criarSugestorDeArquivosDoProjeto(sistemaFalso, pasta)
      const inicio = performance.now()
      const resultado = await sugerir('')
      const duracao = performance.now() - inicio

      expect(duracao).toBeLessThan(150)
      expect(resultado).toEqual(['src/index.ts'])
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  })
})
