import type { RespostaErro } from '@/shared/types/api'
import { toast } from '@/shared/ui/toaster'
import { useMutation } from '@tanstack/react-query'
import axios from 'axios'
import { gerarTokenDeVinculacao } from '../api'

export function useGerarVinculacao() {
  return useMutation({
    mutationFn: gerarTokenDeVinculacao,
    onSuccess: () => {
      toast.success('Novo token de vinculação gerado (válido por 10 minutos).')
    },
    onError: (erro) => {
      if (axios.isAxiosError<RespostaErro>(erro) && erro.response?.data?.error) {
        toast.danger(erro.response.data.error)
        return
      }
      toast.danger('Não foi possível gerar o token de vinculação.')
    },
  })
}
