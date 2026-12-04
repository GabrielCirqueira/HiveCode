import { describe, expect, it } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { RegistradorDeUsoSqlite } from '@/infra/uso/RegistradorDeUsoSqlite'

describe('RegistradorDeUsoSqlite', () => {
  it('grava_lista_e_resume_metadados_de_uso_em_utc_no_sqlite', async () => {
    const pastaTemporaria = mkdtempSync(join(tmpdir(), 'hivecode-uso-'))
    const caminhoBanco = join(pastaTemporaria, 'dados', 'uso.sqlite')
    const registrador = new RegistradorDeUsoSqlite(caminhoBanco)
    try {
      await registrador.registrar({
        provedorId: 'groq',
        modelo: 'llama-3.3-70b-versatile',
        resultado: 'ok',
        tokensDeEntrada: 120,
        tokensDeSaida: 40,
        ocorridoEmUtc: '2026-01-01T12:00:00.000Z',
      })
      await registrador.registrar({
        provedorId: 'groq',
        modelo: 'llama-3.3-70b-versatile',
        resultado: 'limite',
        ocorridoEmUtc: '2026-01-01T12:01:00.000Z',
        resetEmUtc: '2026-01-01T12:05:00.000Z',
      })
      await registrador.registrar({
        provedorId: 'cerebras',
        modelo: 'llama-3.3-70b',
        resultado: 'chave_invalida',
        ocorridoEmUtc: '2026-01-01T12:02:00.000Z',
      })
      registrador.fechar()

      const reaberto = new RegistradorDeUsoSqlite(caminhoBanco)
      try {
        const recentes = reaberto.listarRecentes(10)
        expect(recentes).toHaveLength(3)
        expect(recentes[0]?.provedorId).toBe('cerebras')
        expect(recentes[1]?.resetEmUtc).toBe('2026-01-01T12:05:00.000Z')
        expect(recentes[2]?.tokensDeEntrada).toBe(120)

        expect(reaberto.resumirPorProvedor()).toEqual([
          {
            provedorId: 'cerebras',
            totalDeRequisicoes: 1,
            sucesso: 0,
            limite: 0,
            chaveInvalida: 1,
            erro: 0,
            tokensDeEntrada: 0,
            tokensDeSaida: 0,
          },
          {
            provedorId: 'groq',
            totalDeRequisicoes: 2,
            sucesso: 1,
            limite: 1,
            chaveInvalida: 0,
            erro: 0,
            tokensDeEntrada: 120,
            tokensDeSaida: 40,
            ultimoResetEmUtc: '2026-01-01T12:05:00.000Z',
          },
        ])
      } finally {
        reaberto.fechar()
      }
    } finally {
      registrador.fechar()
      rmSync(pastaTemporaria, { recursive: true, force: true })
    }
  })

  it('nunca_derruba_o_fluxo_quando_falha_ao_gravar_no_sqlite', async () => {
    const pastaTemporaria = mkdtempSync(join(tmpdir(), 'hivecode-uso-falha-'))
    const erros: unknown[] = []
    const registrador = new RegistradorDeUsoSqlite(pastaTemporaria, (erro) => {
      erros.push(erro)
    })
    try {
      await registrador.registrar({
        provedorId: 'groq',
        modelo: 'llama-3.3-70b',
        resultado: 'ok',
        ocorridoEmUtc: '2026-01-01T12:00:00.000Z',
      })

      expect(erros).toHaveLength(1)
      expect(registrador.listarRecentes()).toEqual([])
      expect(registrador.resumirPorProvedor()).toEqual([])
    } finally {
      registrador.fechar()
      rmSync(pastaTemporaria, { recursive: true, force: true })
    }
  })
})
