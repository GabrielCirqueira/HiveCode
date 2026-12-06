import { api } from '@/config/api'
import type { RespostaApi } from '@/shared/types/api'
import type { ChaveCofre, DadosGuardarChave, RespostaVerificacaoChave } from './types'

export async function listarChaves(): Promise<ChaveCofre[]> {
  const { data } = await api.get<RespostaApi<ChaveCofre[]>>('/api/v1/chaves')
  return data.data
}

export async function guardarChave(dados: DadosGuardarChave): Promise<ChaveCofre> {
  const { data } = await api.post<RespostaApi<ChaveCofre>>('/api/v1/chaves', dados)
  return data.data
}

export async function removerChave(uuid: string): Promise<void> {
  await api.delete(`/api/v1/chaves/${uuid}`)
}

export async function verificarChave(uuid: string): Promise<RespostaVerificacaoChave> {
  const { data } = await api.post<RespostaApi<RespostaVerificacaoChave>>(
    `/api/v1/chaves/${uuid}/verificar`,
    {}
  )
  return data.data
}
