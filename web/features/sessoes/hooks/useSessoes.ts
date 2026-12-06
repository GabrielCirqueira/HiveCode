import type { RespostaErro } from '@/shared/types/api'
import { toast } from '@/shared/ui/toaster'
import { useAuthStore } from '@/stores'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { excluirSessao, listarSessoes } from '../api'
import type { FiltroDeSessoes } from '../types'

const CHAVE = ['sessoes', 'lista'] as const

export function useSessoes(filtro: FiltroDeSessoes) {
  const autenticado = useAuthStore((estado) => estado.autenticado)

  return useInfiniteQuery({
    queryKey: [...CHAVE, filtro],
    queryFn: ({ pageParam }) => listarSessoes(filtro, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultima) => ultima.proximoCursor ?? undefined,
    enabled: autenticado,
  })
}

export function useExcluirSessao() {
  const consultas = useQueryClient()

  return useMutation({
    mutationFn: excluirSessao,
    onSuccess: () => {
      consultas.invalidateQueries({ queryKey: CHAVE })
      toast.success('Sessão apagada.')
    },
    onError: (erro: unknown) => {
      const mensagem = axios.isAxiosError<RespostaErro>(erro)
        ? (erro.response?.data?.error ?? 'Não foi possível apagar a sessão.')
        : 'Não foi possível apagar a sessão.'
      toast.danger(mensagem)
    },
  })
}
