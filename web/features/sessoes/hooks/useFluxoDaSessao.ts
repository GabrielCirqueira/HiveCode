import { useAuthStore } from '@/stores'
import { useEffect, useState } from 'react'
import type { EventoDeSessao } from '../types'

function esperar(ms: number): Promise<void> {
  return new Promise((resolver) => {
    setTimeout(resolver, ms)
  })
}

function lerBloco(bloco: string): { sequencia: number | null; evento: EventoDeSessao | null } {
  const id = bloco.match(/^id: (\d+)/m)?.[1]
  const data = bloco.match(/^data: (.+)$/m)?.[1]
  if (!data || data === '{}') {
    return { sequencia: id ? Number(id) : null, evento: null }
  }
  return { sequencia: id ? Number(id) : null, evento: JSON.parse(data) as EventoDeSessao }
}

export function useFluxoDaSessao(uuid: string, ativo: boolean, ultimaConhecida?: number) {
  const [aoVivo, setAoVivo] = useState(false)
  const [extras, setExtras] = useState<EventoDeSessao[]>([])

  useEffect(() => {
    if (!ativo || uuid === '') {
      return
    }
    const controle = new AbortController()
    let parado = false
    let ultima = ultimaConhecida ?? -1

    async function acompanhar() {
      while (!parado) {
        try {
          await lerFluxo(
            uuid,
            () => ultima,
            (seq) => {
              ultima = seq
            },
            controle.signal,
            (evento) => {
              setAoVivo(true)
              setExtras((atual) =>
                atual.some((item) => item.sequencia === evento.sequencia)
                  ? atual
                  : [...atual, evento]
              )
            }
          )
        } catch {
          if (parado) {
            return
          }
          setAoVivo(false)
          await esperar(2000)
        }
      }
    }

    void acompanhar()
    return () => {
      parado = true
      controle.abort()
    }
  }, [uuid, ativo, ultimaConhecida])

  return { aoVivo, extras }
}

async function lerFluxo(
  uuid: string,
  ultima: () => number,
  guardar: (sequencia: number) => void,
  signal: AbortSignal,
  aoEvento: (evento: EventoDeSessao) => void
): Promise<void> {
  const token = useAuthStore.getState().token
  const sequencia = ultima()
  const resposta = await fetch(`/api/v1/sessoes/${uuid}/fluxo`, {
    headers: {
      Accept: 'text/event-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(sequencia >= 0 ? { 'Last-Event-ID': String(sequencia) } : {}),
    },
    signal,
  })
  if (!resposta.ok || !resposta.body) {
    throw new Error('fluxo')
  }
  const leitor = resposta.body.getReader()
  const decodificador = new TextDecoder()
  let resto = ''
  while (!signal.aborted) {
    const pedaco = await leitor.read()
    if (pedaco.done) {
      return
    }
    resto += decodificador.decode(pedaco.value, { stream: true })
    const blocos = resto.split('\n\n')
    resto = blocos.pop() ?? ''
    for (const bloco of blocos) {
      const lido = lerBloco(bloco)
      if (lido.sequencia !== null) {
        guardar(lido.sequencia)
      }
      if (lido.evento) {
        aoEvento(lido.evento)
      }
    }
  }
}
