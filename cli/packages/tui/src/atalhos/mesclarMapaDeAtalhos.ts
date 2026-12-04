import {
  descreverTecla,
  formatarCombinacao,
  normalizarCombinacao,
} from '@tui/atalhos/combinacaoDeTecla'
import {
  ACOES_DE_ATALHO,
  type AcaoDeAtalho,
  ATALHOS_PADRAO,
  DESCRICAO_DAS_ACOES,
  type MapaDeAtalhos,
} from '@tui/atalhos/MapaDeAtalhos'
import type { TeclaDoTerminal } from '@tui/entrada/interpretarTeclaDaEntrada'

export type ResultadoDaMesclagemDeAtalhos = {
  readonly mapa: MapaDeAtalhos
  readonly avisos: readonly string[]
}

export type LinhaDeAjudaDeAtalho = {
  readonly acao: AcaoDeAtalho
  readonly descricao: string
  readonly combinacoes: readonly string[]
}

function ehAcaoConhecida(nome: string): nome is AcaoDeAtalho {
  return (ACOES_DE_ATALHO as readonly string[]).includes(nome)
}

function lerCombinacoes(valor: unknown): readonly string[] | undefined {
  const lista = typeof valor === 'string' ? [valor] : valor
  if (!Array.isArray(lista) || lista.length === 0) {
    return undefined
  }
  const normalizadas = lista.map((item) =>
    typeof item === 'string' ? normalizarCombinacao(item) : undefined,
  )
  return normalizadas.every((item) => item !== undefined)
    ? (normalizadas as readonly string[])
    : undefined
}

export function mesclarMapaDeAtalhos(personalizado: unknown): ResultadoDaMesclagemDeAtalhos {
  if (personalizado === undefined || personalizado === null) {
    return { mapa: ATALHOS_PADRAO, avisos: [] }
  }
  if (typeof personalizado !== 'object' || Array.isArray(personalizado)) {
    return { mapa: ATALHOS_PADRAO, avisos: ['Arquivo de atalhos ignorado: esperado um objeto.'] }
  }
  const mapa: Record<AcaoDeAtalho, readonly string[]> = { ...ATALHOS_PADRAO }
  const avisos: string[] = []
  for (const [nome, valor] of Object.entries(personalizado)) {
    if (!ehAcaoConhecida(nome)) {
      avisos.push(`Atalho ignorado: ação "${nome}" não existe.`)
      continue
    }
    const combinacoes = lerCombinacoes(valor)
    if (!combinacoes) {
      avisos.push(`Atalho ignorado: combinação inválida para "${nome}".`)
      continue
    }
    mapa[nome] = combinacoes
  }
  return { mapa, avisos }
}

export function resolverAcaoDeAtalho(
  mapa: MapaDeAtalhos,
  tecla: TeclaDoTerminal,
): AcaoDeAtalho | undefined {
  const combinacao = descreverTecla(tecla)
  return ACOES_DE_ATALHO.find((acao) => mapa[acao].includes(combinacao))
}

export function listarAtalhosParaAjuda(mapa: MapaDeAtalhos): readonly LinhaDeAjudaDeAtalho[] {
  return ACOES_DE_ATALHO.map((acao) => ({
    acao,
    descricao: DESCRICAO_DAS_ACOES[acao],
    combinacoes: mapa[acao].map(formatarCombinacao),
  }))
}
