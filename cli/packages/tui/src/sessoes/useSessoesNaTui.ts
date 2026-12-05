import type { ResumoDeSessao } from '@hivecode/core'
import { type EstadoDoSeletorDeSessoes, filtrarSessoes } from '@tui/sessoes/filtrarSessoes'
import { useCallback, useMemo, useState } from 'react'

export function useSessoesNaTui(
  listarSessoes: (() => Promise<readonly ResumoDeSessao[]>) | undefined,
  seletor: EstadoDoSeletorDeSessoes,
  diretorioDoProjeto?: string,
) {
  const [sessoesCarregadas, definirSessoesCarregadas] = useState<readonly ResumoDeSessao[]>([])

  const carregarSessoes = useCallback(() => {
    if (!listarSessoes) {
      return
    }
    void listarSessoes().then((lista) => definirSessoesCarregadas(lista))
  }, [listarSessoes])

  const sessoesFiltradas = useMemo(
    () =>
      filtrarSessoes(sessoesCarregadas, {
        consulta: seletor.consulta,
        somenteDiretorioAtual: seletor.somenteDiretorioAtual,
        ...(diretorioDoProjeto !== undefined ? { diretorioAtual: diretorioDoProjeto } : {}),
      }),
    [diretorioDoProjeto, seletor.consulta, seletor.somenteDiretorioAtual, sessoesCarregadas],
  )

  return { carregarSessoes, sessoesFiltradas }
}
