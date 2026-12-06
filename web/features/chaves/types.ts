export type EstadoChave = 'nao_verificada' | 'valida' | 'invalida' | 'sem_cota'

export interface ChaveCofre {
  uuid: string
  provedorSlug: string
  provedorNome: string
  rotulo: string
  mascara: string
  ultimosQuatro: string
  estado: EstadoChave
  ultimaMensagemVerificacao: string | null
  verificadaEm: string | null
  criadoEm: string
}

export interface DadosGuardarChave {
  provedorSlug: string
  chave: string
  rotulo?: string
  verificarAgora?: boolean
}

export interface RespostaVerificacaoChave {
  uuid: string
  estado: EstadoChave
  mensagem: string
  verificadaEm: string
}
