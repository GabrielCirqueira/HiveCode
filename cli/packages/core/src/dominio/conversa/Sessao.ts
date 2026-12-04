import type { Mensagem } from '@/dominio/conversa/Mensagem'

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
