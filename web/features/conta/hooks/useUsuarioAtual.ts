import { useAuthStore } from '@/stores'
import { useQuery } from '@tanstack/react-query'
import { obterUsuarioAtual, renovarSessao } from '../api'

export function useUsuarioAtual() {
  const token = useAuthStore((estado) => estado.token)
  const inicializado = useAuthStore((estado) => estado.inicializado)
  const setAutenticado = useAuthStore((estado) => estado.setAutenticado)
  const limpar = useAuthStore((estado) => estado.limpar)

  return useQuery({
    queryKey: ['conta', 'sessao-atual'],
    queryFn: async () => {
      if (token) {
        try {
          const usuario = await obterUsuarioAtual()
          setAutenticado(usuario, token)
          return usuario
        } catch {
          limpar()
          return null
        }
      }

      try {
        const sessao = await renovarSessao()
        setAutenticado(sessao.usuario, sessao.token)
        return sessao.usuario
      } catch {
        limpar()
        return null
      }
    },
    enabled: !inicializado || Boolean(token),
    retry: false,
    staleTime: 60_000,
  })
}
