import { useQuery } from '@tanstack/react-query'
import { obterVersaoCli } from '../api'

export function useVersaoCli() {
  return useQuery({
    queryKey: ['cli', 'versao'],
    queryFn: obterVersaoCli,
    staleTime: 10 * 60_000,
    retry: false,
  })
}
