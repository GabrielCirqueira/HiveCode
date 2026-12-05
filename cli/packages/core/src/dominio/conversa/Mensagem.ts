import type { ChamadaDeFerramenta } from '@/dominio/conversa/ChamadaDeFerramenta'

export type PapelDaMensagem = 'sistema' | 'usuario' | 'assistente' | 'ferramenta'

export type Mensagem = {
  readonly papel: PapelDaMensagem
  readonly conteudo: string
  readonly chamadaId?: string
  readonly chamadasDeFerramenta?: readonly ChamadaDeFerramenta[]
  readonly provedorId?: string
}
