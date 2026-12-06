import type { Usuario } from '@/shared/types'

export interface DadosCadastroConta {
  nome: string
  email: string
  senha: string
}

export interface DadosEntrarConta {
  email: string
  senha: string
}

export interface RespostaSessaoConta {
  usuario: Usuario
  token: string
}

export interface RespostaSairConta {
  encerrado: boolean
}
