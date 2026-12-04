import type { Mensagem, Sessao } from '@hivecode/core'

export type EstadoDaAbaBackend = {
  sessao: Sessao
  historico: readonly Mensagem[]
}

export function criarEstadoDaAbaBackend(sessao: Sessao): EstadoDaAbaBackend {
  return { sessao, historico: [] }
}
