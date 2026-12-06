import { useAuthStore } from '@/stores'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { anotarRelatorio, atualizarRelatorio, listarRelatorios, obterRelatorio } from '../api'

export function useRelatorios(estado: string, causa: string) {
  const autenticado = useAuthStore((atual) => atual.autenticado)
  return useQuery({
    queryKey: ['relatorios', estado, causa],
    queryFn: () => listarRelatorios(estado, causa),
    enabled: autenticado,
  })
}

export function useRelatorio(uuid: string) {
  const autenticado = useAuthStore((atual) => atual.autenticado)
  return useQuery({
    queryKey: ['relatorios', uuid],
    queryFn: () => obterRelatorio(uuid),
    enabled: autenticado && uuid.length > 0,
  })
}

export function useAnotarRelatorio(uuid: string) {
  const consultas = useQueryClient()
  return useMutation({
    mutationFn: (entrada: { texto: string; sequencia: number | null }) =>
      anotarRelatorio(uuid, entrada.texto, entrada.sequencia),
    onSuccess: () => {
      void consultas.invalidateQueries({ queryKey: ['relatorios', uuid] })
    },
  })
}

export function useAtualizarRelatorio(uuid: string) {
  const consultas = useQueryClient()
  return useMutation({
    mutationFn: (entrada: { estado: string; causa: string; versao?: string }) =>
      atualizarRelatorio(uuid, entrada.estado, entrada.causa, entrada.versao),
    onSuccess: () => {
      void consultas.invalidateQueries({ queryKey: ['relatorios'] })
    },
  })
}
