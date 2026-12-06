import { describe, expect, it } from 'bun:test'
import { chmodSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  ArmazemDeCredenciaisEmArquivo,
  obterCaminhoDeCredenciais,
} from '@/infra/conta/ArmazemDeCredenciaisEmArquivo'

describe('ArmazemDeCredenciaisEmArquivo', () => {
  it('grava_com_modo_0600_e_recusa_permissao_mais_aberta', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-cred-'))
    try {
      const armazem = new ArmazemDeCredenciaisEmArquivo(pasta)
      armazem.salvar({
        perfil: 'local',
        urlServidor: 'http://localhost:8010',
        credencial: 'hvc_abc1234567890abcdef',
        email: 'dev@hivecode.dev',
        dispositivoUuid: 'uuid-1',
        nomeDispositivo: 'Laptop',
        vinculadoEmUtc: '2026-12-06T12:00:00.000Z',
      })
      const caminho = obterCaminhoDeCredenciais('local', pasta)
      expect(statSync(caminho).mode & 0o777).toBe(0o600)
      expect(armazem.carregar('local')?.email).toBe('dev@hivecode.dev')

      chmodSync(caminho, 0o644)
      expect(() => armazem.carregar('local')).toThrow('chmod 600')
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  })
})
