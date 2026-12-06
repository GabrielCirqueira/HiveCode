import { api } from '@/config/api'
import type { RespostaApi } from '@/shared/types/api'
import type { ProvedorCatalogo } from './types'

export async function listarProvedoresCatalogo(): Promise<ProvedorCatalogo[]> {
  const { data } = await api.get<RespostaApi<ProvedorCatalogo[]>>('/api/v1/provedores')
  return data.data
}

export async function obterProvedorCatalogo(slug: string): Promise<ProvedorCatalogo> {
  const { data } = await api.get<RespostaApi<ProvedorCatalogo>>(`/api/v1/provedores/${slug}`)
  return data.data
}
