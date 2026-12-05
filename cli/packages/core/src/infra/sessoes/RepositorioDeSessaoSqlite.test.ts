import { Database } from 'bun:sqlite'
import { describe, expect, it } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  exportarSessaoParaMarkdown,
  resolverSessaoPorPrefixo,
} from '@/dominio/conversa/formatarSessaoEmMarkdown'
import {
  obterCaminhoPadraoDoBancoDeSessoes,
  RepositorioDeSessaoSqlite,
} from '@/infra/sessoes/RepositorioDeSessaoSqlite'
import { ResolvedorDeChavesFalso } from '@/suporte-de-testes/provedores/ResolvedorDeChavesFalso'

describe('RepositorioDeSessaoSqlite', () => {
  it('salva_retoma_lista_atualiza_e_remove_sessoes_persistidas_no_sqlite', async () => {
    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-sessoes-'))
    const caminhoBanco = join(pasta, 'sessoes.sqlite')
    const segredos = new ResolvedorDeChavesFalso({ K: 'segredo-sessao-1234' })
    const repo = new RepositorioDeSessaoSqlite(caminhoBanco, segredos)
    try {
      await repo.salvar({
        id: 's1',
        titulo: '',
        criadaEmUtc: '2026-01-01T10:00:00.000Z',
        atualizadaEmUtc: '2026-01-01T10:05:00.000Z',
        mensagens: [
          {
            papel: 'usuario',
            conteudo:
              'Corrija o bug de autenticação com segredo-sessao-1234\n\n<arquivo caminho="a.ts">codigo</arquivo>',
          },
          {
            papel: 'assistente',
            conteudo: 'Vou verificar.',
            provedorId: 'google-ai-studio',
            chamadasDeFerramenta: [
              {
                id: 'c1',
                nome: 'lerArquivo',
                argumentos: { caminho: 'a.ts' },
                metadadosDoProvedor: { google: { thought_signature: 'SIG_PERSISTIDA' } },
              },
            ],
          },
          { papel: 'ferramenta', chamadaId: 'c1', conteudo: 'ok' },
        ],
      })
      await repo.salvar({
        id: 's2',
        titulo: 'Refatoração do pool',
        criadaEmUtc: '2026-01-01T11:00:00.000Z',
        atualizadaEmUtc: '2026-01-01T11:10:00.000Z',
        mensagens: [{ papel: 'usuario', conteudo: 'Ajuste prioridade' }],
      })
      repo.fechar()

      const reaberto = new RepositorioDeSessaoSqlite(caminhoBanco, segredos)
      try {
        const lista = await reaberto.listar()
        expect(lista.map((s) => s.id)).toEqual(['s2', 's1'])
        expect(lista[1]?.titulo).toBe('Corrija o bug de autenticação com [REDIGIDO]')
        expect(lista[1]?.quantidadeDeMensagens).toBe(3)

        const retomada = await reaberto.buscarPorId('s1')
        expect(retomada?.mensagens[0]?.conteudo).not.toContain('segredo-sessao-1234')
        expect(retomada?.mensagens[1]?.chamadasDeFerramenta?.[0]?.nome).toBe('lerArquivo')
        expect(retomada?.mensagens[1]?.provedorId).toBe('google-ai-studio')
        expect(retomada?.mensagens[1]?.chamadasDeFerramenta?.[0]?.metadadosDoProvedor).toEqual({
          google: { thought_signature: 'SIG_PERSISTIDA' },
        })
        expect(retomada?.mensagens[2]?.chamadaId).toBe('c1')

        await reaberto.remover('s2')
        expect(await reaberto.buscarPorId('s2')).toBeUndefined()
        expect((await reaberto.listar()).map((s) => s.id)).toEqual(['s1'])
      } finally {
        reaberto.fechar()
      }
    } finally {
      repo.fechar()
      rmSync(pasta, { recursive: true, force: true })
    }
  })

  it('usa_diretorio_de_dados_do_usuario_como_caminho_padrao', () => {
    expect(obterCaminhoPadraoDoBancoDeSessoes('/home/dev')).toBe(
      '/home/dev/.local/share/hivecode/sessoes.sqlite',
    )
  })

  it('migra_banco_legado_sem_perder_dados_e_suporta_prefixo_e_exportacao', async () => {
    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-migracao-'))
    const caminhoBanco = join(pasta, 'sessoes.sqlite')
    const legado = new Database(caminhoBanco)
    legado.exec(`
      CREATE TABLE sessoes (
        id TEXT PRIMARY KEY,
        titulo TEXT NOT NULL,
        criada_em_utc TEXT NOT NULL,
        atualizada_em_utc TEXT NOT NULL,
        mensagens_json TEXT NOT NULL,
        quantidade_de_mensagens INTEGER NOT NULL
      );
      INSERT INTO sessoes VALUES (
        'abc12345', 'Conversa antiga', '2026-01-01T00:00:00.000Z',
        '2026-01-01T00:05:00.000Z', '[{"papel":"usuario","conteudo":"oi"}]', 1
      );
    `)
    legado.close()

    const repo = new RepositorioDeSessaoSqlite(caminhoBanco)
    try {
      const antiga = await repo.buscarPorId('abc12345')
      expect(antiga?.titulo).toBe('Conversa antiga')
      expect(antiga?.mensagens).toHaveLength(1)

      await repo.salvar({
        id: 'def67890',
        titulo: 'Nova',
        criadaEmUtc: '2026-01-02T00:00:00.000Z',
        atualizadaEmUtc: '2026-01-02T00:05:00.000Z',
        diretorio: '/tmp/proj',
        provedorFixo: 'groq',
        mensagens: [
          { papel: 'usuario', conteudo: 'Explique o erro' },
          { papel: 'assistente', conteudo: 'Falta importar X.' },
        ],
      })
      const lista = await repo.listar()
      expect(lista).toHaveLength(2)
      expect(lista[0]?.diretorio).toBe('/tmp/proj')
      expect(lista[0]?.previa).toBe('Falta importar X.')
      expect(resolverSessaoPorPrefixo(lista, 'abc').tipo).toBe('encontrada')

      const nova = await repo.buscarPorId('def67890')
      expect(nova?.provedorFixo).toBe('groq')
      const md = nova ? exportarSessaoParaMarkdown(nova) : ''
      expect(md).toContain('# Nova')
      expect(md).toContain('Explique o erro')
    } finally {
      repo.fechar()
      rmSync(pasta, { recursive: true, force: true })
    }
  })
})
