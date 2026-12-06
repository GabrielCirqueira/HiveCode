import { descreverFerramenta } from '@tui/estado/categoriasDeFerramentas'

export type AtividadeAtual = {
  readonly rotulo: string
  readonly alvo?: string
  readonly iniciadaEmMs: number
}

export type ItemDeGrupoDePasso = {
  readonly ferramenta: string
  readonly alvo?: string
  readonly sucesso: boolean
  readonly duracaoMs: number
  readonly motivo?: string
  readonly saidaResumida?: string
}

export type GrupoDePasso = {
  readonly id: string
  readonly lidos: number
  readonly listados: number
  readonly buscas: number
  readonly editados: number
  readonly comandos: number
  readonly falhas: number
  readonly itens: readonly ItemDeGrupoDePasso[]
  readonly notas?: readonly string[]
  readonly expandido: boolean
}

function criarGrupoDePassoVazio(id: string): GrupoDePasso {
  return {
    id,
    lidos: 0,
    listados: 0,
    buscas: 0,
    editados: 0,
    comandos: 0,
    falhas: 0,
    itens: [],
    expandido: false,
  }
}

export function registrarNotaNoGrupo(
  grupoAtual: GrupoDePasso | undefined,
  idSeNovo: string,
  nota: string,
): GrupoDePasso {
  const base = grupoAtual ?? criarGrupoDePassoVazio(idSeNovo)
  return {
    ...base,
    notas: [...(base.notas ?? []), nota],
  }
}

export function registrarConclusaoNoGrupo(
  grupoAtual: GrupoDePasso | undefined,
  idSeNovo: string,
  item: ItemDeGrupoDePasso,
): GrupoDePasso {
  const base = grupoAtual ?? criarGrupoDePassoVazio(idSeNovo)
  const categoria = descreverFerramenta(item.ferramenta).categoria
  return {
    ...base,
    [categoria]: base[categoria] + 1,
    falhas: item.sucesso ? base.falhas : base.falhas + 1,
    itens: [...base.itens, item],
  }
}

function pluralizar(quantidade: number, singular: string, plural: string): string {
  return `${quantidade} ${quantidade === 1 ? singular : plural}`
}

export function formatarResumoDoGrupo(grupo: GrupoDePasso): string {
  const partes: string[] = []
  if (grupo.lidos > 0) {
    partes.push(`Leu ${pluralizar(grupo.lidos, 'arquivo', 'arquivos')}`)
  }
  if (grupo.listados > 0) {
    partes.push(`listou ${pluralizar(grupo.listados, 'pasta', 'pastas')}`)
  }
  if (grupo.buscas > 0) {
    partes.push(pluralizar(grupo.buscas, 'busca', 'buscas'))
  }
  if (grupo.editados > 0) {
    partes.push(`editou ${pluralizar(grupo.editados, 'arquivo', 'arquivos')}`)
  }
  if (grupo.comandos > 0) {
    partes.push(pluralizar(grupo.comandos, 'comando', 'comandos'))
  }
  if (grupo.falhas > 0) {
    partes.push(pluralizar(grupo.falhas, 'falha', 'falhas'))
  }
  const seta = grupo.expandido ? '▾' : '▸'
  return `${seta} ${partes.join(' · ') || 'sem ações'}`
}
