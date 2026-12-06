import { useQuery } from '@tanstack/react-query'
import { listarProvedoresCatalogo } from '../api'

export function useProvedores() {
  return useQuery({
    queryKey: ['catalogo', 'provedores'],
    queryFn: listarProvedoresCatalogo,
    staleTime: 5 * 60_000,
    retry: false,
  })
}
