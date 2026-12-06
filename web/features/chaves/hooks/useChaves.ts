import type { RespostaErro } from '@/shared/types/api'
import { toast } from '@/shared/ui/toaster'
import { useAuthStore } from '@/stores'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { guardarChave, listarChaves, removerChave, verificarChave } from '../api'
import type { DadosGuardarChave } from '../types'

const CHAVE_QUERY_COFRE = ['cofre', 'chaves'] as const

function extrairMensagemErro(erro: unknown, padrao: string): string {
  if (axios.isAxiosError<RespostaErro>(erro) && erro.response?.data?.error) {
    return erro.response.data.error
  }
  return padrao
}

export function useListarChaves(habilitado = true) {
  const autenticado = useAuthStore((estado) => estado.autenticado)

  return useQuery({
    queryKey: CHAVE_QUERY_COFRE,
    queryFn: listarChaves,
    enabled: autenticado && habilitado,
    staleTime: 30_000,
  })
}

export function useGuardarChave() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (dados: DadosGuardarChave) => guardarChave(dados),
    onSuccess: (chave) => {
      queryClient.invalidateQueries({ queryKey: CHAVE_QUERY_COFRE })
      if (chave.estado === 'valida') {
        toast.success(`Chave de ${chave.provedorNome} salva e validada.`)
      } else if (chave.estado === 'invalida') {
        toast.danger(chave.ultimaMensagemVerificacao ?? 'Chave salva, mas recusada pelo provedor.')
      } else if (chave.estado === 'sem_cota') {
        toast.danger(chave.ultimaMensagemVerificacao ?? 'Chave reconhecida, porém sem cota.')
      } else {
        toast.success(`Chave de ${chave.provedorNome} salva no cofre.`)
      }
    },
    onError: (erro) => {
      toast.danger(extrairMensagemErro(erro, 'Não foi possível salvar a chave agora.'))
    },
  })
}

export function useRemoverChave() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (uuid: string) => removerChave(uuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CHAVE_QUERY_COFRE })
      toast.success('Chave removida do cofre.')
    },
    onError: (erro) => {
      toast.danger(extrairMensagemErro(erro, 'Não foi possível remover a chave.'))
    },
  })
}

export function useVerificarChave() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (uuid: string) => verificarChave(uuid),
    onSuccess: (resultado) => {
      queryClient.invalidateQueries({ queryKey: CHAVE_QUERY_COFRE })
      if (resultado.estado === 'valida') {
        toast.success(resultado.mensagem)
      } else {
        toast.danger(resultado.mensagem)
      }
    },
    onError: (erro) => {
      toast.danger(extrairMensagemErro(erro, 'Não foi possível verificar a chave agora.'))
    },
  })
}
