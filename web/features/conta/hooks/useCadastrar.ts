import type { RespostaErro } from '@/shared/types/api'
import { toast } from '@/shared/ui/toaster'
import { useAuthStore } from '@/stores'
import { useMutation } from '@tanstack/react-query'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { cadastrarConta } from '../api'
import type { DadosCadastroConta } from '../types'

export function useCadastrar() {
  const setAutenticado = useAuthStore((estado) => estado.setAutenticado)
  const navigate = useNavigate()

  return useMutation({
    mutationFn: (dados: DadosCadastroConta) => cadastrarConta(dados),
    onSuccess: (sessao) => {
      setAutenticado(sessao.usuario, sessao.token)
      toast.success('Conta criada com sucesso.')
      navigate('/app', { replace: true })
    },
    onError: (erro) => {
      if (axios.isAxiosError<RespostaErro>(erro) && erro.response?.data?.error) {
        toast.danger(erro.response.data.error)
        return
      }
      toast.danger('Não foi possível criar sua conta agora.')
    },
  })
}
