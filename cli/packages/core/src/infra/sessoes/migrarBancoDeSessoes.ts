import type { Database } from 'bun:sqlite'

const VERSAO_ATUAL_DO_ESQUEMA = 2

const SQL_TABELA_BASE = `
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

const COLUNAS_V2: readonly (readonly [string, string])[] = [
  ['diretorio', 'TEXT'],
  ['provedor_fixo', 'TEXT'],
  ['modelo_fixo', 'TEXT'],
  ['total_de_tokens', 'INTEGER NOT NULL DEFAULT 0'],
  ['previa', "TEXT NOT NULL DEFAULT ''"],
]

function lerVersaoDoBanco(banco: Database): number {
  const linha = banco.query('PRAGMA user_version').get() as { readonly user_version: number } | null
  return linha?.user_version ?? 0
}

function listarColunasExistentes(banco: Database): ReadonlySet<string> {
  const linhas = banco.query('PRAGMA table_info(sessoes)').all() as { readonly name: string }[]
  return new Set(linhas.map((item) => item.name))
}

function aplicarMigracaoV2(banco: Database): void {
  const existentes = listarColunasExistentes(banco)
  for (const [nome, definicao] of COLUNAS_V2) {
    if (!existentes.has(nome)) {
      banco.exec(`ALTER TABLE sessoes ADD COLUMN ${nome} ${definicao};`)
    }
  }
  banco.exec(
    'CREATE INDEX IF NOT EXISTS idx_sessoes_diretorio ON sessoes (diretorio, atualizada_em_utc DESC);',
  )
}

export function migrarBancoDeSessoes(banco: Database): void {
  const versao = lerVersaoDoBanco(banco)
  if (versao < 1) {
    banco.exec(SQL_TABELA_BASE)
    banco.exec('PRAGMA user_version = 1;')
  }
  if (versao < VERSAO_ATUAL_DO_ESQUEMA) {
    banco.exec(SQL_TABELA_BASE)
    aplicarMigracaoV2(banco)
    banco.exec(`PRAGMA user_version = ${VERSAO_ATUAL_DO_ESQUEMA};`)
  }
}
