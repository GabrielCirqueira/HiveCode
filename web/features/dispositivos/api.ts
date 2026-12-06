import { api } from '@/config/api'
import type { RespostaApi } from '@/shared/types/api'
import type { DispositivoVinculado, TokenVinculacaoGerado } from './types'

export async function gerarTokenDeVinculacao(): Promise<TokenVinculacaoGerado> {
  const { data } = await api.post<RespostaApi<TokenVinculacaoGerado>>('/api/v1/vinculacoes', {})
  return data.data
}

export async function listarDispositivos(): Promise<DispositivoVinculado[]> {
  const { data } = await api.get<RespostaApi<DispositivoVinculado[]>>('/api/v1/dispositivos')
  return data.data
}

export async function renomearDispositivo(
  uuid: string,
  nome: string
): Promise<DispositivoVinculado> {
  const { data } = await api.patch<RespostaApi<DispositivoVinculado>>(
    `/api/v1/dispositivos/${uuid}`,
    {
      nome,
    }
  )
  return data.data
}

export async function revogarDispositivo(uuid: string): Promise<void> {
  await api.delete(`/api/v1/dispositivos/${uuid}`)
}

export async function revogarTodosDispositivos(): Promise<{ revogados: number }> {
  const { data } = await api.delete<RespostaApi<{ revogados: number }>>('/api/v1/dispositivos')
  return data.data
}
