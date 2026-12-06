import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'

const QUALIDADE_ROTEADOR_DINAMICO = 1
const QUALIDADE_PADRAO = 2

export type EntradaOrdenavel = {
  readonly configuracao: ConfiguracaoDeProvedor
}

function ehModeloRoteadorDinamico(modelo: string): boolean {
  const normalizado = modelo.trim().toLowerCase()
  return (
    normalizado === 'openrouter/free' ||
    normalizado === 'openrouter/auto' ||
    normalizado.endsWith('/free') ||
    normalizado.endsWith('/auto')
  )
}

function obterQualidadeEfetiva(config: ConfiguracaoDeProvedor): number {
  if (config.qualidade !== undefined) {
    return config.qualidade
  }
  return ehModeloRoteadorDinamico(config.modelo) ? QUALIDADE_ROTEADOR_DINAMICO : QUALIDADE_PADRAO
}

function compararRoteadorDinamico(a: EntradaOrdenavel, b: EntradaOrdenavel): number {
  const dinamicoA = ehModeloRoteadorDinamico(a.configuracao.modelo)
  const dinamicoB = ehModeloRoteadorDinamico(b.configuracao.modelo)
  if (dinamicoA === dinamicoB) {
    return 0
  }
  const qualidadeDoDinamico = dinamicoA ? a.configuracao.qualidade : b.configuracao.qualidade
  return qualidadeDoDinamico === undefined ? (dinamicoA ? 1 : -1) : 0
}

function compararEntradas(
  a: EntradaOrdenavel,
  b: EntradaOrdenavel,
  exigeFerramentas: boolean,
): number {
  const diferencaDinamico = compararRoteadorDinamico(a, b)
  if (diferencaDinamico !== 0) {
    return diferencaDinamico
  }
  const ambosDaWeb = a.configuracao.origem === 'web' && b.configuracao.origem === 'web'
  if (exigeFerramentas && !ambosDaWeb) {
    const diferencaQualidade =
      obterQualidadeEfetiva(b.configuracao) - obterQualidadeEfetiva(a.configuracao)
    if (diferencaQualidade !== 0) {
      return diferencaQualidade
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

export function escolherProvedorInicial(
  provedores: readonly ConfiguracaoDeProvedor[],
): ConfiguracaoDeProvedor | undefined {
  const ativos = provedores.filter((item) => item.ligado).map((configuracao) => ({ configuracao }))
  return ordenarEntradasParaPedido(ativos, true)[0]?.configuracao
}
