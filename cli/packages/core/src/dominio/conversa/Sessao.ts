import type { Mensagem } from '@/dominio/conversa/Mensagem'

export type Sessao = {
  readonly id: string
  readonly titulo: string
  readonly criadaEmUtc: string
  readonly atualizadaEmUtc: string
  readonly mensagens: readonly Mensagem[]
  readonly diretorio?: string
  readonly provedorFixo?: string
  readonly modeloFixo?: string
  readonly totalDeTokens?: number
}

export type ResumoDeSessao = {
  readonly id: string
  readonly titulo: string
  readonly criadaEmUtc: string
  readonly atualizadaEmUtc: string
  readonly quantidadeDeMensagens: number
  readonly diretorio?: string
  readonly provedorFixo?: string
  readonly modeloFixo?: string
  readonly totalDeTokens?: number
  readonly previa?: string
}
