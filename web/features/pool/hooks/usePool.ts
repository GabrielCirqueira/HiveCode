import type { RespostaErro } from '@/shared/types/api'
import { toast } from '@/shared/ui/toaster'
import { useAuthStore } from '@/stores'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { atualizarPool, obterPool } from '../api'
import type { PayloadAtualizarPool } from '../types'

export const CHAVE_QUERY_POOL = ['pool'] as const

function mensagemErro(erro: unknown, padrao: string): string {
  if (axios.isAxiosError<RespostaErro>(erro) && erro.response?.data?.error) {
    return erro.response.data.error
  }
  return padrao
}

export function useObterPool() {
  const autenticado = useAuthStore((estado) => estado.autenticado)

  return useQuery({
    queryKey: CHAVE_QUERY_POOL,
    queryFn: obterPool,
    enabled: autenticado,
  })
}

export function useAtualizarPool(aoSalvar?: () => void) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: PayloadAtualizarPool) => atualizarPool(payload),
    onSuccess: (dados) => {
      queryClient.setQueryData(CHAVE_QUERY_POOL, dados)
      toast.success(
        `Pool atualizado (${dados.prontos} provedor(es) prontos para o próximo hivecode sincronizar).`
      )
      aoSalvar?.()
    },
    onError: (erro) => {
      toast.danger(mensagemErro(erro, 'Não foi possível salvar o pool.'))
    },
  })
}
