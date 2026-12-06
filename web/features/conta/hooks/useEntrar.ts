import type { RespostaErro } from '@/shared/types/api'
import { toast } from '@/shared/ui/toaster'
import { useAuthStore } from '@/stores'
import { useMutation } from '@tanstack/react-query'
import axios from 'axios'
import { useLocation, useNavigate } from 'react-router-dom'
import { entrarNaConta } from '../api'
import type { DadosEntrarConta } from '../types'

interface EstadoNavegacao {
  de?: string
}

export function useEntrar() {
  const setAutenticado = useAuthStore((estado) => estado.setAutenticado)
  const navigate = useNavigate()
  const location = useLocation()
  const destino = (location.state as EstadoNavegacao | null)?.de || '/app'

  return useMutation({
    mutationFn: (dados: DadosEntrarConta) => entrarNaConta(dados),
    onSuccess: (sessao) => {
      setAutenticado(sessao.usuario, sessao.token)
      toast.success('Sessão iniciada com sucesso.')
      navigate(destino, { replace: true })
    },
    onError: (erro) => {
      if (axios.isAxiosError<RespostaErro>(erro) && erro.response?.data?.error) {
        toast.danger(erro.response.data.error)
        return
      }
      toast.danger('Não foi possível entrar agora. Tente novamente.')
    },
  })
}
