import { criarEstadoDasAbas, type EstadoDasAbas } from '@tui/abas/EstadoDasAbas'

export type AcaoDasAbas =
  | { readonly tipo: 'Criar'; readonly id: string; readonly titulo: string }
  | {
      readonly tipo: 'Fechar'
      readonly id: string
      readonly substituta?: { readonly id: string; readonly titulo: string }
    }
  | { readonly tipo: 'Ativar'; readonly id: string }
  | { readonly tipo: 'Seguinte' }
  | { readonly tipo: 'Anterior' }
  | { readonly tipo: 'DefinirTitulo'; readonly id: string; readonly titulo: string }
  | { readonly tipo: 'MarcarExecutando'; readonly id: string | undefined }

function indiceAtivo(estado: EstadoDasAbas): number {
  return Math.max(0, estado.ordem.indexOf(estado.ativaId))
}

function ativarPorDeslocamento(estado: EstadoDasAbas, passo: number): EstadoDasAbas {
  if (estado.ordem.length === 0) {
    return estado
  }
  const total = estado.ordem.length
  const proximo = (indiceAtivo(estado) + passo + total) % total
  const id = estado.ordem[proximo]
  return id === undefined ? estado : { ...estado, ativaId: id }
}

function fecharAba(
  estado: EstadoDasAbas,
  id: string,
  substituta?: { readonly id: string; readonly titulo: string },
): EstadoDasAbas {
  if (!estado.ordem.includes(id)) {
    return estado
  }
  if (estado.ordem.length === 1) {
    return substituta ? criarEstadoDasAbas(substituta.id, substituta.titulo) : estado
  }
  const ordem = estado.ordem.filter((item) => item !== id)
  const { [id]: _removido, ...titulos } = estado.titulos
  const ativaId =
    estado.ativaId === id
      ? (ordem[Math.min(indiceAtivo(estado), ordem.length - 1)] ?? ordem[0] ?? estado.ativaId)
      : estado.ativaId
  return {
    ...estado,
    ordem,
    titulos,
    ativaId,
    executandoId: estado.executandoId === id ? undefined : estado.executandoId,
  }
}

export function reduzirAbas(estado: EstadoDasAbas, acao: AcaoDasAbas): EstadoDasAbas {
  switch (acao.tipo) {
    case 'Criar':
      return {
        ...estado,
        ordem: [...estado.ordem, acao.id],
        ativaId: acao.id,
        titulos: { ...estado.titulos, [acao.id]: acao.titulo },
      }
    case 'Fechar':
      return fecharAba(estado, acao.id, acao.substituta)
    case 'Ativar':
      return estado.ordem.includes(acao.id) ? { ...estado, ativaId: acao.id } : estado
    case 'Seguinte':
      return ativarPorDeslocamento(estado, 1)
    case 'Anterior':
      return ativarPorDeslocamento(estado, -1)
    case 'DefinirTitulo':
      return {
        ...estado,
        titulos: { ...estado.titulos, [acao.id]: acao.titulo },
      }
    case 'MarcarExecutando':
      return { ...estado, executandoId: acao.id }
  }
}
