import { api } from '@/config/api'
import type { RespostaApi } from '@/shared/types/api'
import type { DetalheDaSessao, FiltroDeSessoes, PaginaDeEventos, PaginaDeSessoes } from './types'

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

export async function obterSessao(uuid: string): Promise<DetalheDaSessao> {
  const { data } = await api.get<RespostaApi<DetalheDaSessao>>(`/api/v1/sessoes/${uuid}`)
  return data.data
}

export async function listarEventos(
  uuid: string,
  depois: number,
  tipos: string
): Promise<PaginaDeEventos> {
  const { data } = await api.get<RespostaApi<PaginaDeEventos>>(`/api/v1/sessoes/${uuid}/eventos`, {
    params: { depois, limite: 200, ...(tipos ? { tipos } : {}) },
  })
  return data.data
}

export async function excluirSessao(uuid: string): Promise<void> {
  await api.delete(`/api/v1/sessoes/${uuid}`)
}
