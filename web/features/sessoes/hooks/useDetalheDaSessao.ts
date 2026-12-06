import { useAuthStore } from '@/stores'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { listarEventos, obterSessao } from '../api'

export function useDetalheDaSessao(uuid: string) {
  const autenticado = useAuthStore((estado) => estado.autenticado)

  return useQuery({
    queryKey: ['sessoes', 'detalhe', uuid],
    queryFn: () => obterSessao(uuid),
    enabled: autenticado && uuid.length > 0,
  })
}

export function useEventosDaSessao(uuid: string, tipos: string, depoisInicial: number) {
  const autenticado = useAuthStore((estado) => estado.autenticado)

  return useInfiniteQuery({
    queryKey: ['sessoes', 'eventos', uuid, tipos, depoisInicial],
    queryFn: ({ pageParam }) => listarEventos(uuid, pageParam, tipos),
    initialPageParam: depoisInicial,
    getNextPageParam: (ultima) => ultima.proximaSequencia ?? undefined,
    enabled: autenticado && uuid.length > 0,
  })
}
