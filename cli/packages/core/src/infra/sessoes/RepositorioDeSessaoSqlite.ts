import { Database } from 'bun:sqlite'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import { gerarTituloDeSessao } from '@/dominio/conversa/gerarTituloDeSessao'
import type { Mensagem } from '@/dominio/conversa/Mensagem'
import type { ResumoDeSessao, Sessao } from '@/dominio/conversa/Sessao'
import { ocultarSegredosEmMensagem } from '@/dominio/seguranca/ocultarSegredosEmEstruturas'
import type { RepositorioDeSessao } from '@/portas/agente/RepositorioDeSessao'
import type { ResolvedorDeChaves } from '@/portas/provedores/ResolvedorDeChaves'

const SQL_CRIAR_TABELA = `
CREATE TABLE IF NOT EXISTS sessoes (
  id TEXT PRIMARY KEY,
  titulo TEXT NOT NULL,
  criada_em_utc TEXT NOT NULL,
  atualizada_em_utc TEXT NOT NULL,
  mensagens_json TEXT NOT NULL,
  quantidade_de_mensagens INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessoes_atualizada_em
  ON sessoes (atualizada_em_utc DESC);
`

const SQL_SALVAR_SESSAO = `
INSERT INTO sessoes (
  id,
  titulo,
  criada_em_utc,
  atualizada_em_utc,
  mensagens_json,
  quantidade_de_mensagens
) VALUES (?, ?, ?, ?, ?, ?)
ON CONFLICT(id) DO UPDATE SET
  titulo = excluded.titulo,
  atualizada_em_utc = excluded.atualizada_em_utc,
  mensagens_json = excluded.mensagens_json,
  quantidade_de_mensagens = excluded.quantidade_de_mensagens
`

const SQL_BUSCAR_POR_ID = `
SELECT id, titulo, criada_em_utc, atualizada_em_utc, mensagens_json
FROM sessoes
WHERE id = ?
`

const SQL_LISTAR_SESSOES = `
SELECT id, titulo, criada_em_utc, atualizada_em_utc, quantidade_de_mensagens
FROM sessoes
ORDER BY atualizada_em_utc DESC, id ASC
`

const SQL_REMOVER_SESSAO = 'DELETE FROM sessoes WHERE id = ?'

const EsquemaDeChamadaPersistida = z.object({
  id: z.string(),
  nome: z.string(),
  argumentos: z.record(z.string(), z.unknown()),
  metadadosDoProvedor: z.record(z.string(), z.unknown()).optional(),
})

const EsquemaDeMensagemPersistida = z.object({
  papel: z.enum(['sistema', 'usuario', 'assistente', 'ferramenta']),
  conteudo: z.string(),
  chamadaId: z.string().optional(),
  chamadasDeFerramenta: z.array(EsquemaDeChamadaPersistida).optional(),
  provedorId: z.string().optional(),
})

const EsquemaDeMensagensPersistidas = z.array(EsquemaDeMensagemPersistida)

type LinhaDeSessao = {
  readonly id: string
  readonly titulo: string
  readonly criada_em_utc: string
  readonly atualizada_em_utc: string
  readonly mensagens_json: string
}

type LinhaDeResumo = {
  readonly id: string
  readonly titulo: string
  readonly criada_em_utc: string
  readonly atualizada_em_utc: string
  readonly quantidade_de_mensagens: number
}

function normalizarChamadaPersistida(
  chamada: z.infer<typeof EsquemaDeChamadaPersistida>,
): NonNullable<Mensagem['chamadasDeFerramenta']>[number] {
  return {
    id: chamada.id,
    nome: chamada.nome,
    argumentos: chamada.argumentos,
    ...(chamada.metadadosDoProvedor !== undefined
      ? { metadadosDoProvedor: chamada.metadadosDoProvedor }
      : {}),
  }
}

function normalizarMensagemPersistida(item: z.infer<typeof EsquemaDeMensagemPersistida>): Mensagem {
  return {
    papel: item.papel,
    conteudo: item.conteudo,
    ...(item.chamadaId !== undefined ? { chamadaId: item.chamadaId } : {}),
    ...(item.provedorId !== undefined ? { provedorId: item.provedorId } : {}),
    ...(item.chamadasDeFerramenta !== undefined
      ? { chamadasDeFerramenta: item.chamadasDeFerramenta.map(normalizarChamadaPersistida) }
      : {}),
  }
}

function deserializarMensagens(json: string): readonly Mensagem[] {
  const bruto: unknown = JSON.parse(json)
  const validado = EsquemaDeMensagensPersistidas.parse(bruto)
  return validado.map(normalizarMensagemPersistida)
}

export function obterCaminhoPadraoDoBancoDeSessoes(diretorioHome?: string): string {
  const base = diretorioHome ?? homedir()
  return join(base, '.local', 'share', 'hivecode', 'sessoes.sqlite')
}

export class RepositorioDeSessaoSqlite implements RepositorioDeSessao {
  private banco: Database | undefined

  constructor(
    private readonly caminhoDoBanco: string,
    private readonly resolvedorDeChaves?: ResolvedorDeChaves,
  ) {}

  async salvar(sessao: Sessao): Promise<void> {
    const segredos = this.resolvedorDeChaves?.listarSegredosConhecidos() ?? []
    const mensagensSeguras = sessao.mensagens.map((mensagem) =>
      ocultarSegredosEmMensagem(mensagem, segredos),
    )
    const titulo =
      sessao.titulo.trim().length > 0 ? sessao.titulo.trim() : gerarTituloDeSessao(mensagensSeguras)
    const banco = this.obterBanco()
    banco
      .query(SQL_SALVAR_SESSAO)
      .run(
        sessao.id,
        titulo,
        sessao.criadaEmUtc,
        sessao.atualizadaEmUtc,
        JSON.stringify(mensagensSeguras),
        mensagensSeguras.length,
      )
  }

  async buscarPorId(id: string): Promise<Sessao | undefined> {
    const banco = this.obterBanco()
    const linha = banco.query(SQL_BUSCAR_POR_ID).get(id) as LinhaDeSessao | null
    if (!linha) {
      return undefined
    }
    return {
      id: linha.id,
      titulo: linha.titulo,
      criadaEmUtc: linha.criada_em_utc,
      atualizadaEmUtc: linha.atualizada_em_utc,
      mensagens: deserializarMensagens(linha.mensagens_json),
    }
  }

  async listar(): Promise<readonly ResumoDeSessao[]> {
    const banco = this.obterBanco()
    const linhas = banco.query(SQL_LISTAR_SESSOES).all() as LinhaDeResumo[]
    return linhas.map((linha) => ({
      id: linha.id,
      titulo: linha.titulo,
      criadaEmUtc: linha.criada_em_utc,
      atualizadaEmUtc: linha.atualizada_em_utc,
      quantidadeDeMensagens: linha.quantidade_de_mensagens,
    }))
  }

  async remover(id: string): Promise<void> {
    const banco = this.obterBanco()
    banco.query(SQL_REMOVER_SESSAO).run(id)
  }

  fechar(): void {
    if (!this.banco) {
      return
    }
    this.banco.close()
    this.banco = undefined
  }

  private obterBanco(): Database {
    if (this.banco) {
      return this.banco
    }
    if (this.caminhoDoBanco !== ':memory:') {
      mkdirSync(dirname(this.caminhoDoBanco), { recursive: true })
    }
    const banco = new Database(this.caminhoDoBanco)
    banco.exec(SQL_CRIAR_TABELA)
    this.banco = banco
    return banco
  }
}
