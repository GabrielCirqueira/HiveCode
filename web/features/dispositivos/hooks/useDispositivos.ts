import type { RespostaErro } from '@/shared/types/api'
import { toast } from '@/shared/ui/toaster'
import { useAuthStore } from '@/stores'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  listarDispositivos,
  renomearDispositivo,
  revogarDispositivo,
  revogarTodosDispositivos,
} from '../api'

const CHAVE_DISPOSITIVOS = ['dispositivos', 'lista'] as const

function mensagemErro(erro: unknown, padrao: string): string {
  if (axios.isAxiosError<RespostaErro>(erro) && erro.response?.data?.error) {
    return erro.response.data.error
  }
  return padrao
}

export function useListarDispositivos() {
  const autenticado = useAuthStore((estado) => estado.autenticado)

  return useQuery({
    queryKey: CHAVE_DISPOSITIVOS,
    queryFn: listarDispositivos,
    enabled: autenticado,
    staleTime: 30_000,
  })
}

export function useRenomearDispositivo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ uuid, nome }: { uuid: string; nome: string }) => renomearDispositivo(uuid, nome),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CHAVE_DISPOSITIVOS })
      toast.success('Nome do dispositivo atualizado.')
    },
    onError: (erro) => {
      toast.danger(mensagemErro(erro, 'Não foi possível renomear o dispositivo.'))
    },
  })
}

export function useRevogarDispositivo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (uuid: string) => revogarDispositivo(uuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CHAVE_DISPOSITIVOS })
      toast.success('Acesso do dispositivo revogado.')
    },
    onError: (erro) => {
      toast.danger(mensagemErro(erro, 'Não foi possível revogar o dispositivo.'))
    },
  })
}

export function useRevogarTodosDispositivos() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: revogarTodosDispositivos,
    onSuccess: (dados) => {
      queryClient.invalidateQueries({ queryKey: CHAVE_DISPOSITIVOS })
      toast.success(`${dados.revogados} dispositivo(s) desconectado(s).`)
    },
    onError: (erro) => {
      toast.danger(mensagemErro(erro, 'Não foi possível desconectar todos os dispositivos.'))
    },
  })
}
