import { toast } from '@/shared/ui/toaster'
import { useAuthStore } from '@/stores'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { sairDaConta } from '../api'

export function useSair() {
  const limpar = useAuthStore((estado) => estado.limpar)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: sairDaConta,
    onSettled: () => {
      limpar()
      queryClient.clear()
      toast.success('Você saiu da sua conta.')
      navigate('/entrar', { replace: true })
    },
  })
}
