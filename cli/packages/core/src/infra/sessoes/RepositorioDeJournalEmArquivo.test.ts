import { describe, expect, it } from 'bun:test'
import { mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { criarRegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'
import { RepositorioDeJournalEmArquivo } from '@/infra/sessoes/RepositorioDeJournalEmArquivo'

describe('RepositorioDeJournalEmArquivo', () => {
  it('acrescenta_com_modo_0600_lista_e_le_em_fluxo', async () => {
    const diretorio = mkdtempSync(join(tmpdir(), 'hivecode-journal-'))
    try {
      const repo = new RepositorioDeJournalEmArquivo(diretorio)
      const registro = criarRegistroDeSessao(
        { sequencia: 0, instante: '2026-12-06T18:00:00.000Z' },
        'sessao_iniciada',
        {
          ambiente: {
            versaoDoCli: '0.2.3',
            sistema: 'linux',
            bun: '1.4.5',
            shell: 'zsh',
            projeto: { nome: 'HiveCode' },
          },
        },
      )
      expect(await repo.acrescentar('sessao/um', registro)).toBe('gravado')
      const arquivo = join(diretorio, 'sessao_um.jsonl')
      expect(statSync(arquivo).mode & 0o777).toBe(0o600)
      const lista = await repo.listar()
      expect(lista[0]?.id).toBe('sessao_um')
      expect(lista[0]?.projeto).toBe('HiveCode')
      const linhas: string[] = []
      await repo.lerLinhas('sessao/um', (linha) => linhas.push(linha))
      expect(linhas).toHaveLength(1)
      expect(linhas[0]).toContain('HiveCode')
    } finally {
      rmSync(diretorio, { recursive: true, force: true })
    }
  })
})
