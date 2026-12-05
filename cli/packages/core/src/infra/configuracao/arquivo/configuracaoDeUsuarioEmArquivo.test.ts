import { describe, expect, it } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  carregarConfiguracaoDeUsuario,
  salvarConfiguracaoDeUsuario,
} from '@/infra/configuracao/arquivo/configuracaoDeUsuarioEmArquivo'

describe('configuracaoDeUsuarioEmArquivo', () => {
  it('retorna_padroes_quando_arquivo_nao_existe_e_persiste_atualizacoes', () => {
    const home = mkdtempSync(join(tmpdir(), 'hivecode-cfg-'))
    try {
      const inicial = carregarConfiguracaoDeUsuario(home)
      expect(inicial.modoDeFerramentas).toBe('resumido')
      expect(inicial.animacoes).toBe('completas')

      const salva = salvarConfiguracaoDeUsuario(
        { modoDeFerramentas: 'completo', tema: 'neon' },
        home,
      )
      expect(salva.modoDeFerramentas).toBe('completo')
      expect(salva.tema).toBe('neon')

      const recarregada = carregarConfiguracaoDeUsuario(home)
      expect(recarregada.modoDeFerramentas).toBe('completo')
      expect(recarregada.tema).toBe('neon')
      expect(recarregada.copiarAoSelecionar).toBe(true)
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })
})
