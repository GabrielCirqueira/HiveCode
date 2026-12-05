import type { ChamadaDeFerramenta } from '@/dominio/conversa/ChamadaDeFerramenta'
import type { Mensagem } from '@/dominio/conversa/Mensagem'

export type DefinicaoDeFerramenta = {
  readonly nome: string
  readonly descricao: string
  readonly parametrosJson: Readonly<Record<string, unknown>>
}

export type UsoDeTokens = {
  readonly entrada: number
  readonly saida: number
}

export type PedidoDeConversa = {
  readonly mensagens: readonly Mensagem[]
  readonly ferramentas?: readonly DefinicaoDeFerramenta[]
  readonly sinalDeCancelamento?: AbortSignal
  readonly aoReceberTrecho?: (trecho: string) => void
  readonly preferenciaDeProvedorId?: string
}

export type RespostaDeConversa = {
  readonly texto: string
  readonly chamadas: readonly ChamadaDeFerramenta[]
  readonly uso?: UsoDeTokens
  readonly provedorId?: string
}
