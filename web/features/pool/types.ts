export type ModeloDoPool = {
  id: string
  nome: string
  contexto: number
}

export type ItemDoPool = {
  provedorSlug: string
  provedorNome: string
  plano: 'gratis' | 'freemium' | 'pago_barato' | 'local'
  privacidade: 'nao_treina' | 'pode_treinar' | 'exige_aceite'
  podeTreinar: boolean
  privacidadeConfirmada: boolean
  qualidadeParaCodigo: number
  temChave: boolean
  estadoDaChave: string | null
  modelo: string
  modelosDisponiveis: ModeloDoPool[]
  ordem: number
  ligado: boolean
  papeis: string[]
  confirmarPrivacidade?: boolean
}

export type RespostaDoPool = {
  prontos: number
  totalComChave: number
  itens: ItemDoPool[]
}

export type PayloadAtualizarPool = {
  itens: Array<{
    provedorSlug: string
    modelo: string
    ordem: number
    ligado: boolean
    papeis: string[]
    confirmarPrivacidade: boolean
  }>
}
