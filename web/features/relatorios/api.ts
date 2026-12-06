import { api } from '@/config/api'
import type { RespostaApi } from '@/shared/types/api'
import type { Anotacao, RelatorioDetalhado, RelatorioListado } from './types'

export async function listarRelatorios(estado: string, causa: string): Promise<RelatorioListado[]> {
  const { data } = await api.get<RespostaApi<{ itens: RelatorioListado[] }>>('/api/v1/relatorios', {
    params: {
      ...(estado ? { estado } : {}),
      ...(causa ? { causa } : {}),
    },
  })
  return data.data.itens
}

export async function obterRelatorio(uuid: string): Promise<RelatorioDetalhado> {
  const { data } = await api.get<RespostaApi<RelatorioDetalhado>>(`/api/v1/relatorios/${uuid}`)
  return data.data
}

export async function anotarRelatorio(
  uuid: string,
  texto: string,
  sequenciaDoEvento: number | null
): Promise<Anotacao> {
  const { data } = await api.post<RespostaApi<Anotacao>>(`/api/v1/relatorios/${uuid}/anotacoes`, {
    texto,
    sequenciaDoEvento,
  })
  return data.data
}

export async function baixarPacote(
  uuid: string,
  formato: 'markdown' | 'json',
  sequencias: number[]
): Promise<string> {
  const { data } = await api.get<RespostaApi<{ conteudo: string }>>(
    `/api/v1/relatorios/${uuid}/pacote`,
    { params: { formato, ...(sequencias.length > 0 ? { sequencias: sequencias.join(',') } : {}) } }
  )
  return data.data.conteudo
}

export async function atualizarRelatorio(
  uuid: string,
  estado: string,
  causa: string,
  versao?: string
): Promise<RelatorioListado> {
  const { data } = await api.patch<RespostaApi<RelatorioListado>>(`/api/v1/relatorios/${uuid}`, {
    ...(estado ? { estado } : {}),
    ...(causa ? { causa } : {}),
    ...(versao ? { versao } : {}),
  })
  return data.data
}
