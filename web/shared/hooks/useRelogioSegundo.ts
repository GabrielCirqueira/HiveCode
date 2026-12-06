import { useMountEffect } from '@/shared/hooks'
import { useState } from 'react'

export function useRelogioSegundo(): number {
  const [agoraEmMs, setAgoraEmMs] = useState(() => Date.now())

  useMountEffect(() => {
    const id = window.setInterval(() => {
      setAgoraEmMs(Date.now())
    }, 1000)

    return () => {
      window.clearInterval(id)
    }
  })

  return agoraEmMs
}
