import { describe, expect, it } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import { SistemaDeArquivosLocal } from '@/infra/sistema/arquivos/SistemaDeArquivosLocal'

describe('SistemaDeArquivosLocal (sandbox de caminhos)', () => {
  it('le_escreve_verifica_e_lista_arquivos_dentro_da_raiz_do_projeto', async () => {
    const raiz = mkdtempSync(join(tmpdir(), 'hivecode-fs-'))
    try {
      const fs = new SistemaDeArquivosLocal(raiz)

      await fs.escreverTexto('src/a.ts', 'export const a = 1')
      await fs.escreverTexto('README.md', '# Projeto')

      expect(await fs.existe('src/a.ts')).toBe(true)
      expect(await fs.existe('inexistente.ts')).toBe(false)
      expect(await fs.lerTexto('src/a.ts')).toBe('export const a = 1')
      expect(await fs.listar('.')).toEqual(['README.md', 'src/a.ts'])
      expect(await fs.listar('src')).toEqual(['src/a.ts'])
    } finally {
      rmSync(raiz, { recursive: true, force: true })
    }
  })

  it('bloqueia_subida_com_dois_pontos_e_caminho_absoluto_fora_da_raiz', async () => {
    const base = mkdtempSync(join(tmpdir(), 'hivecode-fs-fora-'))
    const raiz = join(base, 'projeto')
    mkdirSync(raiz, { recursive: true })
    writeFileSync(join(base, 'segredo.txt'), 'confidencial', 'utf8')
    try {
      const fs = new SistemaDeArquivosLocal(raiz)

      await expect(fs.lerTexto('../segredo.txt')).rejects.toBeInstanceOf(ArquivoForaDoProjeto)
      await expect(fs.escreverTexto('a/../../segredo.txt', 'x')).rejects.toBeInstanceOf(
        ArquivoForaDoProjeto,
      )
      await expect(fs.lerTexto(join(base, 'segredo.txt'))).rejects.toBeInstanceOf(
        ArquivoForaDoProjeto,
      )
      await expect(fs.existe('/etc/passwd')).rejects.toBeInstanceOf(ArquivoForaDoProjeto)
    } finally {
      rmSync(base, { recursive: true, force: true })
    }
  })

  it('bloqueia_links_simbolicos_de_arquivo_e_diretorio_e_nao_os_segue_ao_listar', async () => {
    const base = mkdtempSync(join(tmpdir(), 'hivecode-fs-link-'))
    const raiz = join(base, 'projeto')
    const fora = join(base, 'externo')
    mkdirSync(raiz, { recursive: true })
    mkdirSync(fora, { recursive: true })
    writeFileSync(join(fora, 'alvo.txt'), 'externo', 'utf8')
    writeFileSync(join(raiz, 'normal.txt'), 'ok', 'utf8')
    symlinkSync(join(fora, 'alvo.txt'), join(raiz, 'link-arquivo.txt'))
    symlinkSync(fora, join(raiz, 'link-pasta'))
    try {
      const fs = new SistemaDeArquivosLocal(raiz)

      await expect(fs.lerTexto('link-arquivo.txt')).rejects.toBeInstanceOf(ArquivoForaDoProjeto)
      await expect(fs.lerTexto('link-pasta/alvo.txt')).rejects.toBeInstanceOf(ArquivoForaDoProjeto)
      await expect(fs.escreverTexto('link-pasta/novo.txt', 'x')).rejects.toBeInstanceOf(
        ArquivoForaDoProjeto,
      )
      await expect(fs.listar('link-pasta')).rejects.toBeInstanceOf(ArquivoForaDoProjeto)
      expect(await fs.listar('.')).toEqual(['normal.txt'])
    } finally {
      rmSync(base, { recursive: true, force: true })
    }
  })
})
