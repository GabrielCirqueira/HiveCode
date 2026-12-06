import type { Usuario } from '@/shared/types'
import { create } from 'zustand'

interface AuthStore {
  usuario: Usuario | null
  token: string | null
  autenticado: boolean
  inicializado: boolean
  setAutenticado: (usuario: Usuario, token: string) => void
  setToken: (token: string) => void
  marcarInicializado: () => void
  limpar: () => void
}

export const useAuthStore = create<AuthStore>()((set) => ({
  usuario: null,
  token: null,
  autenticado: false,
  inicializado: false,

  setAutenticado: (usuario, token) => {
    set({ usuario, token, autenticado: true, inicializado: true })
  },

  setToken: (token) => {
    set({ token, autenticado: true, inicializado: true })
  },

  marcarInicializado: () => {
    set({ inicializado: true })
  },

  limpar: () => {
    set({ usuario: null, token: null, autenticado: false, inicializado: true })
  },
}))
