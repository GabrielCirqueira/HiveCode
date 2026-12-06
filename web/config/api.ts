import type { Usuario } from '@/shared/types'
import type { RespostaApi } from '@/shared/types/api'
import { useAuthStore } from '@/stores'
import axios from 'axios'

interface RespostaRenovacao {
  usuario: Usuario
  token: string
}

function baseDaApi(): string {
  const configurada = import.meta.env.VITE_API_URL ?? ''
  if (typeof window === 'undefined' || configurada === '') {
    return configurada
  }

  const destino = new URL(configurada, window.location.origin)
  const pagina = new URL(window.location.origin)
  const loopback = destino.hostname === 'localhost' || destino.hostname === '127.0.0.1'
  const paginaLocal = pagina.hostname === 'localhost' || pagina.hostname === '127.0.0.1'

  if (loopback && paginaLocal && destino.port === pagina.port) {
    return ''
  }

  return configurada
}

export const api = axios.create({
  baseURL: baseDaApi(),
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  withCredentials: true,
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

type FilaPendente = { resolve: (token: string) => void; reject: (err: unknown) => void }

let renovando = false
let filaDeEspera: FilaPendente[] = []

function liberarFila(erro: unknown, token: string | null) {
  for (const entrada of filaDeEspera) {
    if (erro || !token) {
      entrada.reject(erro)
    } else {
      entrada.resolve(token)
    }
  }
  filaDeEspera = []
}

function ehRotaSemRenovacao(url?: string): boolean {
  if (!url) {
    return false
  }
  return (
    url.includes('/api/v1/conta/renovar') ||
    url.includes('/api/v1/conta/entrar') ||
    url.includes('/api/v1/conta/cadastro') ||
    url.includes('/api/v1/conta/sair')
  )
}

api.interceptors.response.use(
  (response) => response,
  async (erro: unknown) => {
    if (!axios.isAxiosError(erro)) {
      return Promise.reject(erro)
    }

    const requisicaoOriginal = erro.config as typeof erro.config & { _tentativaRenovacao?: boolean }
    if (!requisicaoOriginal) {
      return Promise.reject(erro)
    }

    if (
      erro.response?.status !== 401 ||
      requisicaoOriginal._tentativaRenovacao ||
      ehRotaSemRenovacao(requisicaoOriginal.url)
    ) {
      if (erro.response?.status === 401 && !ehRotaSemRenovacao(requisicaoOriginal.url)) {
        useAuthStore.getState().limpar()
      }
      return Promise.reject(erro)
    }

    if (renovando) {
      return new Promise<string>((resolve, reject) => {
        filaDeEspera.push({ resolve, reject })
      }).then((novoToken) => {
        requisicaoOriginal.headers = requisicaoOriginal.headers ?? {}
        requisicaoOriginal.headers.Authorization = `Bearer ${novoToken}`
        return api(requisicaoOriginal)
      })
    }

    requisicaoOriginal._tentativaRenovacao = true
    renovando = true

    try {
      const { data } = await axios.post<RespostaApi<RespostaRenovacao>>(
        `${api.defaults.baseURL ?? ''}/api/v1/conta/renovar`,
        {},
        { withCredentials: true }
      )
      useAuthStore.getState().setAutenticado(data.data.usuario, data.data.token)
      liberarFila(null, data.data.token)

      requisicaoOriginal.headers = requisicaoOriginal.headers ?? {}
      requisicaoOriginal.headers.Authorization = `Bearer ${data.data.token}`
      return api(requisicaoOriginal)
    } catch (erroRenovacao) {
      liberarFila(erroRenovacao, null)
      if (axios.isAxiosError(erroRenovacao) && erroRenovacao.response?.status === 429) {
        return Promise.reject(erroRenovacao)
      }
      useAuthStore.getState().limpar()
      return Promise.reject(erroRenovacao)
    } finally {
      renovando = false
    }
  }
)
