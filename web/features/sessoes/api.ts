import { api } from '@/config/api'
import type { RespostaApi } from '@/shared/types/api'
import type { FiltroDeSessoes, PaginaDeSessoes } from './types'

export async function listarSessoes(
  filtro: FiltroDeSessoes,
  cursor?: string
): Promise<PaginaDeSessoes> {
  const { data } = await api.get<RespostaApi<PaginaDeSessoes>>('/api/v1/sessoes', {
    params: {
      ...filtro,
      limite: 20,
      ...(cursor ? { cursor } : {}),
    },
  })
  return data.data
}

export async function excluirSessao(uuid: string): Promise<void> {
  await api.delete(`/api/v1/sessoes/${uuid}`)
}
