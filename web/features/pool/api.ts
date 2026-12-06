import { api } from '@/config/api'
import type { RespostaApi } from '@/shared/types/api'
import type { PayloadAtualizarPool, RespostaDoPool } from './types'

export async function obterPool(): Promise<RespostaDoPool> {
  const { data } = await api.get<RespostaApi<RespostaDoPool>>('/api/v1/pool')
  return data.data
}

export async function atualizarPool(payload: PayloadAtualizarPool): Promise<RespostaDoPool> {
  const { data } = await api.put<RespostaApi<RespostaDoPool>>('/api/v1/pool', payload)
  return data.data
}
