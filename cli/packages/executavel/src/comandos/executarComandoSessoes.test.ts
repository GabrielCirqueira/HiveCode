import { describe, expect, it } from 'bun:test'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { analisarArgumentosDeRetomada } from '@executavel/comandos/analisarArgumentosDeRetomada'
import { executarComandoSessoes } from '@executavel/comandos/executarComandoSessoes'
import { obterCaminhoPadraoDoBancoDeSessoes, RepositorioDeSessaoSqlite } from '@hivecode/core'

describe('executarComandoSessoes e analisarArgumentosDeRetomada', () => {
  it('analisa_flags_continuar_e_retomar', () => {
    expect(analisarArgumentosDeRetomada(['-c'])).toEqual({ continuarMaisRecente: true })
    expect(analisarArgumentosDeRetomada(['--retomar', 'abc123'])).toEqual({
      continuarMaisRecente: false,
      retomarTermo: 'abc123',
    })
    expect(analisarArgumentosDeRetomada(['-r', 'xyz'])).toEqual({
      continuarMaisRecente: false,
      retomarTermo: 'xyz',
    })
  })

  it('lista_em_json_exporta_em_markdown_e_apaga_por_prefixo', async () => {
    const home = mkdtempSync(join(tmpdir(), 'hivecode-cli-sess-'))
    const projeto = join(home, 'proj')
    const repo = new RepositorioDeSessaoSqlite(obterCaminhoPadraoDoBancoDeSessoes(home))
    try {
      await repo.salvar({
        id: 'sessao-alfa-111',
        titulo: 'Corrigir login',
        criadaEmUtc: '2026-01-01T10:00:00.000Z',
        atualizadaEmUtc: '2026-01-01T10:05:00.000Z',
        diretorio: projeto,
        mensagens: [
          { papel: 'usuario', conteudo: 'Arrume o login' },
          { papel: 'assistente', conteudo: 'Pronto.' },
        ],
      })
      repo.fechar()

      const listaJson = await executarComandoSessoes({
        argumentos: ['--json'],
        diretorioDoProjeto: projeto,
        diretorioHome: home,
      })
      expect(listaJson.codigoDeSaida).toBe(0)
      const parsed = JSON.parse(listaJson.saida) as { readonly id: string }[]
      expect(parsed.map((s) => s.id)).toEqual(['sessao-alfa-111'])

      const arquivoMd = join(home, 'exportada.md')
      const exportacao = await executarComandoSessoes({
        argumentos: ['exportar', 'sessao-alfa', arquivoMd],
        diretorioDoProjeto: projeto,
        diretorioHome: home,
      })
      expect(exportacao.codigoDeSaida).toBe(0)
      expect(readFileSync(arquivoMd, 'utf8')).toContain('# Corrigir login')

      const remocao = await executarComandoSessoes({
        argumentos: ['apagar', 'sessao-alfa'],
        diretorioDoProjeto: projeto,
        diretorioHome: home,
      })
      expect(remocao.codigoDeSaida).toBe(0)
      expect(remocao.saida).toContain('removida')
    } finally {
      repo.fechar()
      rmSync(home, { recursive: true, force: true })
    }
  })
})
