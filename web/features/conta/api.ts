import { api } from '@/config/api'
import type { Usuario } from '@/shared/types'
import type { RespostaApi } from '@/shared/types/api'
import type {
  DadosCadastroConta,
  DadosEntrarConta,
  RespostaSairConta,
  RespostaSessaoConta,
} from './types'

export async function cadastrarConta(dados: DadosCadastroConta): Promise<RespostaSessaoConta> {
  const { data } = await api.post<RespostaApi<RespostaSessaoConta>>('/api/v1/conta/cadastro', dados)
  return data.data
}

export async function entrarNaConta(dados: DadosEntrarConta): Promise<RespostaSessaoConta> {
  const { data } = await api.post<RespostaApi<RespostaSessaoConta>>('/api/v1/conta/entrar', dados)
  return data.data
}

export async function renovarSessao(): Promise<RespostaSessaoConta> {
  const { data } = await api.post<RespostaApi<RespostaSessaoConta>>('/api/v1/conta/renovar', {})
  return data.data
}

export async function sairDaConta(): Promise<RespostaSairConta> {
  const { data } = await api.post<RespostaApi<RespostaSairConta>>('/api/v1/conta/sair', {})
  return data.data
}

export interface EventoDeAtividade {
  uuid: string
  tipo: string
  rotulo: string
  detalhe: string | null
  dispositivoNome: string | null
  ip: string
  ocorridoEm: string
}

export async function obterUsuarioAtual(): Promise<Usuario> {
  const { data } = await api.get<RespostaApi<Usuario>>('/api/v1/conta/eu')
  return data.data
}

export async function listarAtividadeDeSeguranca(): Promise<EventoDeAtividade[]> {
  const { data } = await api.get<RespostaApi<EventoDeAtividade[]>>('/api/v1/conta/atividade')
  return data.data
}
