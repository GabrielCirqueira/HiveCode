import { Database } from 'bun:sqlite'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import { extrairPreviaDaSessao } from '@/dominio/conversa/formatarSessaoEmMarkdown'
import { gerarTituloDeSessao } from '@/dominio/conversa/gerarTituloDeSessao'
import type { Mensagem } from '@/dominio/conversa/Mensagem'
import type { ResumoDeSessao, Sessao } from '@/dominio/conversa/Sessao'
import { ocultarSegredosEmMensagem } from '@/dominio/seguranca/ocultarSegredosEmEstruturas'
import { migrarBancoDeSessoes } from '@/infra/sessoes/migrarBancoDeSessoes'
import type { RepositorioDeSessao } from '@/portas/agente/RepositorioDeSessao'
import type { ResolvedorDeChaves } from '@/portas/provedores/ResolvedorDeChaves'

const SQL_SALVAR_SESSAO = `
INSERT INTO sessoes (
  id, titulo, criada_em_utc, atualizada_em_utc, mensagens_json,
  quantidade_de_mensagens, diretorio, provedor_fixo, modelo_fixo, total_de_tokens, previa
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(id) DO UPDATE SET
  titulo = excluded.titulo,
  atualizada_em_utc = excluded.atualizada_em_utc,
  mensagens_json = excluded.mensagens_json,
  quantidade_de_mensagens = excluded.quantidade_de_mensagens,
  diretorio = COALESCE(excluded.diretorio, sessoes.diretorio),
  provedor_fixo = excluded.provedor_fixo,
  modelo_fixo = excluded.modelo_fixo,
  total_de_tokens = excluded.total_de_tokens,
  previa = excluded.previa
`

const SQL_BUSCAR_POR_ID = `
SELECT id, titulo, criada_em_utc, atualizada_em_utc, mensagens_json,
       diretorio, provedor_fixo, modelo_fixo, total_de_tokens
FROM sessoes WHERE id = ?
`

const SQL_LISTAR_SESSOES = `
SELECT id, titulo, criada_em_utc, atualizada_em_utc, quantidade_de_mensagens,
       diretorio, provedor_fixo, modelo_fixo, total_de_tokens, previa
FROM sessoes ORDER BY atualizada_em_utc DESC, id ASC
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
  readonly diretorio: string | null
  readonly provedor_fixo: string | null
  readonly modelo_fixo: string | null
  readonly total_de_tokens: number
}

type LinhaDeResumo = {
  readonly id: string
  readonly titulo: string
  readonly criada_em_utc: string
  readonly atualizada_em_utc: string
  readonly quantidade_de_mensagens: number
  readonly diretorio: string | null
  readonly provedor_fixo: string | null
  readonly modelo_fixo: string | null
  readonly total_de_tokens: number
  readonly previa: string
}

function deserializarMensagens(json: string): readonly Mensagem[] {
  const validado = EsquemaDeMensagensPersistidas.parse(JSON.parse(json))
  return validado.map((item) => ({
    papel: item.papel,
    conteudo: item.conteudo,
    ...(item.chamadaId !== undefined ? { chamadaId: item.chamadaId } : {}),
    ...(item.provedorId !== undefined ? { provedorId: item.provedorId } : {}),
    ...(item.chamadasDeFerramenta !== undefined
      ? {
          chamadasDeFerramenta: item.chamadasDeFerramenta.map((c) => ({
            id: c.id,
            nome: c.nome,
            argumentos: c.argumentos,
            ...(c.metadadosDoProvedor !== undefined
              ? { metadadosDoProvedor: c.metadadosDoProvedor }
              : {}),
          })),
        }
      : {}),
  }))
}

function estimarTokensSimples(mensagens: readonly Mensagem[]): number {
  let caracteres = 0
  for (const msg of mensagens) {
    caracteres += msg.conteudo.length
  }
  return Math.ceil(caracteres / 4)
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
    const mensagensSeguras = sessao.mensagens.map((m) => ocultarSegredosEmMensagem(m, segredos))
    const titulo =
      sessao.titulo.trim().length > 0 ? sessao.titulo.trim() : gerarTituloDeSessao(mensagensSeguras)
    const tokens = sessao.totalDeTokens ?? estimarTokensSimples(mensagensSeguras)
    const previa = extrairPreviaDaSessao(mensagensSeguras)
    this.obterBanco()
      .query(SQL_SALVAR_SESSAO)
      .run(
        sessao.id,
        titulo,
        sessao.criadaEmUtc,
        sessao.atualizadaEmUtc,
        JSON.stringify(mensagensSeguras),
        mensagensSeguras.length,
        sessao.diretorio ?? null,
        sessao.provedorFixo ?? null,
        sessao.modeloFixo ?? null,
        tokens,
        previa,
      )
  }

  async buscarPorId(id: string): Promise<Sessao | undefined> {
    const linha = this.obterBanco().query(SQL_BUSCAR_POR_ID).get(id) as LinhaDeSessao | null
    if (!linha) {
      return undefined
    }
    return {
      id: linha.id,
      titulo: linha.titulo,
      criadaEmUtc: linha.criada_em_utc,
      atualizadaEmUtc: linha.atualizada_em_utc,
      mensagens: deserializarMensagens(linha.mensagens_json),
      ...(linha.diretorio !== null ? { diretorio: linha.diretorio } : {}),
      ...(linha.provedor_fixo !== null ? { provedorFixo: linha.provedor_fixo } : {}),
      ...(linha.modelo_fixo !== null ? { modeloFixo: linha.modelo_fixo } : {}),
      totalDeTokens: linha.total_de_tokens,
    }
  }

  async listar(): Promise<readonly ResumoDeSessao[]> {
    const linhas = this.obterBanco().query(SQL_LISTAR_SESSOES).all() as LinhaDeResumo[]
    return linhas.map((linha) => ({
      id: linha.id,
      titulo: linha.titulo,
      criadaEmUtc: linha.criada_em_utc,
      atualizadaEmUtc: linha.atualizada_em_utc,
      quantidadeDeMensagens: linha.quantidade_de_mensagens,
      ...(linha.diretorio !== null ? { diretorio: linha.diretorio } : {}),
      ...(linha.provedor_fixo !== null ? { provedorFixo: linha.provedor_fixo } : {}),
      ...(linha.modelo_fixo !== null ? { modeloFixo: linha.modelo_fixo } : {}),
      totalDeTokens: linha.total_de_tokens,
      ...(linha.previa.length > 0 ? { previa: linha.previa } : {}),
    }))
  }

  async remover(id: string): Promise<void> {
    this.obterBanco().query(SQL_REMOVER_SESSAO).run(id)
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
    migrarBancoDeSessoes(banco)
    this.banco = banco
    return banco
  }
}
