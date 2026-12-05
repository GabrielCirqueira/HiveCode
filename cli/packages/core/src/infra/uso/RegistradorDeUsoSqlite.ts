import { Database } from 'bun:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import type {
  RegistroDeUso,
  ResultadoDoUso,
  ResumoDeUsoPorProvedor,
} from '@/dominio/provedores/RegistroDeUso'
import type { RegistradorDeUso } from '@/portas/provedores/RegistradorDeUso'

const SQL_CRIAR_TABELA = `
CREATE TABLE IF NOT EXISTS registros_de_uso (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  provedor_id TEXT NOT NULL,
  modelo TEXT NOT NULL,
  resultado TEXT NOT NULL,
  status_http INTEGER,
  tokens_de_entrada INTEGER,
  tokens_de_saida INTEGER,
  ocorrido_em_utc TEXT NOT NULL,
  reset_em_utc TEXT
);
CREATE INDEX IF NOT EXISTS idx_registros_de_uso_provedor_data
  ON registros_de_uso (provedor_id, ocorrido_em_utc);
`

const SQL_INSERIR_REGISTRO = `
INSERT INTO registros_de_uso (
  provedor_id,
  modelo,
  resultado,
  status_http,
  tokens_de_entrada,
  tokens_de_saida,
  ocorrido_em_utc,
  reset_em_utc
) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`

const SQL_LISTAR_RECENTES = `
SELECT
  provedor_id,
  modelo,
  resultado,
  status_http,
  tokens_de_entrada,
  tokens_de_saida,
  ocorrido_em_utc,
  reset_em_utc
FROM registros_de_uso
ORDER BY id DESC
LIMIT ?
`

const SQL_RESUMIR_POR_PROVEDOR = `
SELECT
  provedor_id,
  COUNT(*) AS total_de_requisicoes,
  SUM(CASE WHEN resultado = 'ok' THEN 1 ELSE 0 END) AS sucesso,
  SUM(CASE WHEN resultado = 'limite' THEN 1 ELSE 0 END) AS limite,
  SUM(CASE WHEN resultado = 'chave_invalida' THEN 1 ELSE 0 END) AS chave_invalida,
  SUM(CASE WHEN resultado = 'erro' THEN 1 ELSE 0 END) AS erro,
  COALESCE(SUM(tokens_de_entrada), 0) AS tokens_de_entrada,
  COALESCE(SUM(tokens_de_saida), 0) AS tokens_de_saida,
  MAX(reset_em_utc) AS ultimo_reset_em_utc
FROM registros_de_uso
GROUP BY provedor_id
ORDER BY provedor_id ASC
`

type LinhaDeRegistro = {
  readonly provedor_id: string
  readonly modelo: string
  readonly resultado: ResultadoDoUso
  readonly status_http: number | null
  readonly tokens_de_entrada: number | null
  readonly tokens_de_saida: number | null
  readonly ocorrido_em_utc: string
  readonly reset_em_utc: string | null
}

type LinhaDeResumo = {
  readonly provedor_id: string
  readonly total_de_requisicoes: number
  readonly sucesso: number
  readonly limite: number
  readonly chave_invalida: number
  readonly erro: number
  readonly tokens_de_entrada: number
  readonly tokens_de_saida: number
  readonly ultimo_reset_em_utc: string | null
}

function mapearLinhaParaRegistro(linha: LinhaDeRegistro): RegistroDeUso {
  return {
    provedorId: linha.provedor_id,
    modelo: linha.modelo,
    resultado: linha.resultado,
    ocorridoEmUtc: linha.ocorrido_em_utc,
    ...(linha.status_http !== null ? { statusHttp: linha.status_http } : {}),
    ...(linha.tokens_de_entrada !== null ? { tokensDeEntrada: linha.tokens_de_entrada } : {}),
    ...(linha.tokens_de_saida !== null ? { tokensDeSaida: linha.tokens_de_saida } : {}),
    ...(linha.reset_em_utc !== null ? { resetEmUtc: linha.reset_em_utc } : {}),
  }
}

function mapearLinhaParaResumo(linha: LinhaDeResumo): ResumoDeUsoPorProvedor {
  const base: ResumoDeUsoPorProvedor = {
    provedorId: linha.provedor_id,
    totalDeRequisicoes: linha.total_de_requisicoes,
    sucesso: linha.sucesso,
    limite: linha.limite,
    chaveInvalida: linha.chave_invalida,
    erro: linha.erro,
    tokensDeEntrada: linha.tokens_de_entrada,
    tokensDeSaida: linha.tokens_de_saida,
  }
  return linha.ultimo_reset_em_utc !== null
    ? { ...base, ultimoResetEmUtc: linha.ultimo_reset_em_utc }
    : base
}

function garantirColunaStatusHttp(banco: Database): void {
  const colunas = banco.query('PRAGMA table_info(registros_de_uso)').all() as Array<{
    readonly name: string
  }>
  if (!colunas.some((coluna) => coluna.name === 'status_http')) {
    banco.exec('ALTER TABLE registros_de_uso ADD COLUMN status_http INTEGER')
  }
}

export class RegistradorDeUsoSqlite implements RegistradorDeUso {
  private banco: Database | undefined

  constructor(
    private readonly caminhoDoBanco: string,
    private readonly aoFalhar?: (erro: unknown) => void,
  ) {}

  async registrar(registro: RegistroDeUso): Promise<void> {
    try {
      const banco = this.obterBanco()
      banco
        .query(SQL_INSERIR_REGISTRO)
        .run(
          registro.provedorId,
          registro.modelo,
          registro.resultado,
          registro.statusHttp ?? null,
          registro.tokensDeEntrada ?? null,
          registro.tokensDeSaida ?? null,
          registro.ocorridoEmUtc,
          registro.resetEmUtc ?? null,
        )
    } catch (erro) {
      this.aoFalhar?.(erro)
    }
  }

  listarRecentes(limite = 100): readonly RegistroDeUso[] {
    try {
      const banco = this.obterBanco()
      const linhas = banco.query(SQL_LISTAR_RECENTES).all(limite) as LinhaDeRegistro[]
      return linhas.map(mapearLinhaParaRegistro)
    } catch (erro) {
      this.aoFalhar?.(erro)
      return []
    }
  }

  resumirPorProvedor(): readonly ResumoDeUsoPorProvedor[] {
    try {
      const banco = this.obterBanco()
      const linhas = banco.query(SQL_RESUMIR_POR_PROVEDOR).all() as LinhaDeResumo[]
      return linhas.map(mapearLinhaParaResumo)
    } catch (erro) {
      this.aoFalhar?.(erro)
      return []
    }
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
    garantirColunaStatusHttp(banco)
    this.banco = banco
    return banco
  }
}
