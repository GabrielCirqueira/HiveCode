import type { Mensagem } from './Mensagem'

export type Sessao = {
  readonly id: string
  readonly titulo: string
  readonly criadaEmUtc: string
  readonly atualizadaEmUtc: string
  readonly mensagens: readonly Mensagem[]
}

export type ResumoDeSessao = {
  readonly id: string
  readonly titulo: string
  readonly criadaEmUtc: string
  readonly atualizadaEmUtc: string
  readonly quantidadeDeMensagens: number
}

