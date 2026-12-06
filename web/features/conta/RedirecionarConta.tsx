import { Navigate, useLocation } from 'react-router-dom'
import type { AbaDeConta } from './hooks/useAbrirConta'

interface EstadoOrigem {
  de?: string
}

export function RedirecionarConta({ aba }: { aba: AbaDeConta }) {
  const location = useLocation()
  const de = (location.state as EstadoOrigem | null)?.de
  return <Navigate to="/" replace state={{ conta: aba, de }} />
}
