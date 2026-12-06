import { paletteToken } from '@/config/theme/theme'
import { useUsuarioAtual } from '@/features/conta/hooks/useUsuarioAtual'
import { useAuthStore } from '@/stores'
import { Center, Spinner } from '@chakra-ui/react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

export function RotaProtegida() {
  const autenticado = useAuthStore((estado) => estado.autenticado)
  const inicializado = useAuthStore((estado) => estado.inicializado)
  const location = useLocation()
  const { isLoading } = useUsuarioAtual()

  if (!inicializado || isLoading) {
    return (
      <Center minH="60vh">
        <Spinner size="lg" color={paletteToken('brand', 400)} />
      </Center>
    )
  }

  if (!autenticado) {
    return <Navigate to="/" replace state={{ conta: 'entrar', de: location.pathname }} />
  }

  return <Outlet />
}
