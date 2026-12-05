import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'

const QUALIDADE_PADRAO = 2

export type EntradaOrdenavel = {
  readonly configuracao: ConfiguracaoDeProvedor
}

function compararEntradas(
  a: EntradaOrdenavel,
  b: EntradaOrdenavel,
  exigeFerramentas: boolean,
): number {
  if (exigeFerramentas) {
    const qualidadeA = a.configuracao.qualidade ?? QUALIDADE_PADRAO
    const qualidadeB = b.configuracao.qualidade ?? QUALIDADE_PADRAO
    if (qualidadeA !== qualidadeB) {
      return qualidadeB - qualidadeA
    }
  }
  return a.configuracao.prioridade - b.configuracao.prioridade
}

export function ordenarEntradasParaPedido<T extends EntradaOrdenavel>(
  entradas: readonly T[],
  exigeFerramentas: boolean,
  preferenciaDeProvedorId?: string,
): readonly T[] {
  const ordenadas = [...entradas].sort((a, b) => compararEntradas(a, b, exigeFerramentas))
  if (!preferenciaDeProvedorId) {
    return ordenadas
  }
  const indicePreferido = ordenadas.findIndex(
    (item) => item.configuracao.id === preferenciaDeProvedorId,
  )
  if (indicePreferido <= 0) {
    return ordenadas
  }
  const preferido = ordenadas[indicePreferido]
  if (!preferido) {
    return ordenadas
  }
  return [
    preferido,
    ...ordenadas.slice(0, indicePreferido),
    ...ordenadas.slice(indicePreferido + 1),
  ]
}
