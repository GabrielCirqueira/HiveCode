import { api } from '@/config/api'
import { toast } from '@/shared/ui/toaster'
import { useAuthStore } from '@/stores'
import { Button, Text, VStack } from '@chakra-ui/react'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

export function MeusDados() {
  const limpar = useAuthStore((estado) => estado.limpar)
  const navegar = useNavigate()
  const exportar = useMutation({
    mutationFn: async () => {
      const { data } = await api.get<Blob>('/api/v1/conta/exportacao', { responseType: 'blob' })
      const url = URL.createObjectURL(data)
      const link = document.createElement('a')
      link.href = url
      link.download = 'hivecode-dados.json'
      link.click()
      URL.revokeObjectURL(url)
    },
    onError: () => toast.danger('Não foi possível exportar os dados.'),
  })
  const apagarSessoes = useMutation({
    mutationFn: async () => api.delete('/api/v1/conta/sessoes'),
    onSuccess: () => toast.success('Sessões apagadas. Relatórios ligados a elas também saíram.'),
    onError: () => toast.danger('Não foi possível apagar as sessões.'),
  })
  const apagarConta = useMutation({
    mutationFn: async () => api.delete('/api/v1/conta'),
    onSuccess: () => {
      limpar()
      void navegar('/', { replace: true })
    },
    onError: () => toast.danger('Não foi possível apagar a conta.'),
  })

  return (
    <VStack align="stretch" gap="3">
      <Text fontFamily="mono" fontSize="xs" color={'hivecode.grey.400'}>
        MEUS DADOS
      </Text>
      <Text fontSize="sm" color={'hivecode.grey.300'}>
        A exportação traz sessões e relatórios, sem chaves. Apagar a conta remove o cofre, os
        dispositivos, as sessões e revoga o CLI.
      </Text>
      <Button onClick={() => exportar.mutate()} loading={exportar.isPending}>
        Exportar JSON
      </Button>
      <Button
        variant="outline"
        onClick={() => apagarSessoes.mutate()}
        loading={apagarSessoes.isPending}
      >
        Apagar sessões
      </Button>
      <Button
        colorPalette="red"
        onClick={() => apagarConta.mutate()}
        loading={apagarConta.isPending}
      >
        Apagar conta
      </Button>
    </VStack>
  )
}
