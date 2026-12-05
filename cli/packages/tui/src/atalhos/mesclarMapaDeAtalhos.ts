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

const LIMITE_DE_ENTRADAS_DE_ATALHO = 100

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
  if (!Array.isArray(lista) || lista.length === 0 || lista.length > 10) {
    return undefined
  }
  const normalizadas = lista.map((item) =>
    typeof item === 'string' && item.trim().length > 0 ? normalizarCombinacao(item) : undefined,
  )
  return normalizadas.every((item) => item !== undefined)
    ? Array.from(new Set(normalizadas as readonly string[]))
    : undefined
}

function detectarConflitos(mapa: MapaDeAtalhos, avisos: string[]): void {
  const donoPorTecla = new Map<string, AcaoDeAtalho>()
  for (const acao of ACOES_DE_ATALHO) {
    for (const combinacao of mapa[acao]) {
      const anterior = donoPorTecla.get(combinacao)
      if (anterior && anterior !== acao) {
        avisos.push(
          `Conflito de atalho "${combinacao}" entre "${anterior}" e "${acao}" (mantendo "${anterior}").`,
        )
      } else {
        donoPorTecla.set(combinacao, acao)
      }
    }
  }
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
  const entradas = Object.entries(personalizado).slice(0, LIMITE_DE_ENTRADAS_DE_ATALHO)
  if (Object.keys(personalizado).length > LIMITE_DE_ENTRADAS_DE_ATALHO) {
    avisos.push(`Arquivo de atalhos truncado para ${LIMITE_DE_ENTRADAS_DE_ATALHO} entradas.`)
  }
  for (const [nome, valor] of entradas) {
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
  detectarConflitos(mapa, avisos)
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
