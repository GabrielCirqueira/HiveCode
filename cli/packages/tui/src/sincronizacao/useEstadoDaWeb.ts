import { type EstadoDaSincronizacaoWeb, rotuloDaSincronizacaoWeb } from '@hivecode/core'
import { useEffect, useState } from 'react'

export function useEstadoDaWeb(obter?: () => EstadoDaSincronizacaoWeb): string {
  const [rotulo, setRotulo] = useState(() => (obter ? rotuloDaSincronizacaoWeb(obter()) : ''))
  useEffect(() => {
    if (!obter) {
      return
    }
    const atualizar = () => setRotulo(rotuloDaSincronizacaoWeb(obter()))
    atualizar()
    const id = setInterval(atualizar, 1_000)
    return () => clearInterval(id)
  }, [obter])
  return rotulo
}
