export type ResumoDeAba = {
  readonly id: string
  readonly titulo: string
  readonly ocupado: boolean
}

export type EstadoDasAbas = {
  readonly ordem: readonly string[]
  readonly ativaId: string
  readonly executandoId: string | undefined
  readonly titulos: Readonly<Record<string, string>>
}

export function criarEstadoDasAbas(idInicial: string, tituloInicial: string): EstadoDasAbas {
  return {
    ordem: [idInicial],
    ativaId: idInicial,
    executandoId: undefined,
    titulos: { [idInicial]: tituloInicial },
  }
}

export function listarResumosDasAbas(
  estado: EstadoDasAbas,
  ocupados: Readonly<Record<string, boolean>>,
): readonly ResumoDeAba[] {
  return estado.ordem.map((id) => ({
    id,
    titulo: estado.titulos[id] ?? id,
    ocupado: ocupados[id] === true,
  }))
}
