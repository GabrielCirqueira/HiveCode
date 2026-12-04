import type { EstadoDaEntrada } from '@tui/entrada/EstadoDaEntrada'

const LIMITE_DO_HISTORICO_DE_ENTRADA = 100

export type SentidoDoHistorico = 'anterior' | 'proximo'

export function registrarNoHistorico(estado: EstadoDaEntrada, texto: string): EstadoDaEntrada {
  const limpo = texto.trim()
  const ultimo = estado.historico[estado.historico.length - 1]
  if (limpo.length === 0 || ultimo === limpo) {
    return { ...estado, posicaoNoHistorico: null }
  }
  const historico = [...estado.historico, limpo].slice(-LIMITE_DO_HISTORICO_DE_ENTRADA)
  return { ...estado, historico, posicaoNoHistorico: null }
}

function carregarItemDoHistorico(estado: EstadoDaEntrada, posicao: number): EstadoDaEntrada {
  const texto = estado.historico[posicao] ?? ''
  return {
    ...estado,
    texto,
    cursor: texto.length,
    posicaoNoHistorico: posicao,
    sugestoes: [],
    indiceDaSugestao: 0,
  }
}

export function navegarNoHistorico(
  estado: EstadoDaEntrada,
  sentido: SentidoDoHistorico,
): EstadoDaEntrada {
  if (estado.historico.length === 0) {
    return estado
  }
  if (sentido === 'anterior') {
    if (estado.posicaoNoHistorico === null) {
      const comRascunho = { ...estado, rascunho: estado.texto }
      return carregarItemDoHistorico(comRascunho, estado.historico.length - 1)
    }
    return carregarItemDoHistorico(estado, Math.max(0, estado.posicaoNoHistorico - 1))
  }
  if (estado.posicaoNoHistorico === null) {
    return estado
  }
  const proxima = estado.posicaoNoHistorico + 1
  if (proxima >= estado.historico.length) {
    return {
      ...estado,
      texto: estado.rascunho,
      cursor: estado.rascunho.length,
      posicaoNoHistorico: null,
      sugestoes: [],
      indiceDaSugestao: 0,
    }
  }
  return carregarItemDoHistorico(estado, proxima)
}
