import { api } from '@/config/api'
import type { RespostaApi } from '@/shared/types/api'
import type { ManifestoVersaoCli } from './types'

export async function obterVersaoCli(): Promise<ManifestoVersaoCli> {
  const { data } = await api.get<RespostaApi<ManifestoVersaoCli>>('/api/v1/cli/versao')
  return data.data
}
