import { useLocation, useNavigate } from 'react-router-dom'

export type AbaDeConta = 'entrar' | 'criar'

interface EstadoDaConta {
  conta?: AbaDeConta
  de?: string
}

export function useAbrirConta() {
  const navigate = useNavigate()
  const location = useLocation()

  return (aba: AbaDeConta) => {
    const atual = location.state as EstadoDaConta | null
    navigate(location.pathname, {
      preventScrollReset: true,
      state: { conta: aba, de: atual?.de },
    })
  }
}
