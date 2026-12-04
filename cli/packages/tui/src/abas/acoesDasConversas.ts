import {
  criarEstadoInicialPorAba,
  type EstadosPorAba,
  removerEstadoDaAba,
} from '@tui/abas/criarEstadoInicialPorAba'
import type { AcaoDasAbas } from '@tui/abas/reduzirAbas'
import type { CriadorDeAbaBackend } from '@tui/abas/tiposDasAbas'
import type { AcaoDaInterface, OpcoesIniciaisDaInterface } from '@tui/estado/EstadoDaInterface'
import type { NomeDoTema } from '@tui/temas/TemaDoHivecode'
import type { Dispatch, SetStateAction } from 'react'

export type RefsDasAbas = {
  readonly ativaId: string
  readonly ordem: readonly string[]
  readonly executandoId: string | undefined
}

type ParametrosComCriador = OpcoesIniciaisDaInterface & {
  readonly aoCriarAbaBackend: CriadorDeAbaBackend
}

type MutadoresDasAbas = {
  readonly definirEstados: Dispatch<SetStateAction<EstadosPorAba>>
  readonly despacharAbas: Dispatch<AcaoDasAbas>
}

export function criarAbaNaConversa(
  parametros: ParametrosComCriador,
  temaAtual: NomeDoTema | undefined,
  mutadores: MutadoresDasAbas,
): void {
  const nova = parametros.aoCriarAbaBackend()
  const tema = temaAtual ?? parametros.nomeDoTemaInicial
  mutadores.definirEstados((atuais) => ({
    ...atuais,
    [nova.id]: criarEstadoInicialPorAba(parametros, nova.titulo, tema),
  }))
  mutadores.despacharAbas({ tipo: 'Criar', id: nova.id, titulo: nova.titulo })
}

export function fecharAbaNaConversa(
  parametros: ParametrosComCriador,
  refs: RefsDasAbas,
  controladores: Record<string, AbortController | undefined>,
  mutadores: MutadoresDasAbas,
): void {
  const id = refs.ativaId
  controladores[id]?.abort()
  const substituta = refs.ordem.length === 1 ? parametros.aoCriarAbaBackend() : undefined
  if (substituta) {
    mutadores.definirEstados({
      [substituta.id]: criarEstadoInicialPorAba(parametros, substituta.titulo),
    })
  } else {
    mutadores.definirEstados((atuais) => removerEstadoDaAba(atuais, id))
  }
  mutadores.despacharAbas({
    tipo: 'Fechar',
    id,
    ...(substituta ? { substituta } : {}),
  })
}

export function interromperAba(
  refs: RefsDasAbas,
  controladores: Record<string, AbortController | undefined>,
  despachar: (abaId: string, acao: AcaoDaInterface) => void,
  despacharAbas: Dispatch<AcaoDasAbas>,
): void {
  const abaId = refs.executandoId ?? refs.ativaId
  const controlador = controladores[abaId]
  if (!controlador || controlador.signal.aborted) {
    return
  }
  controlador.abort()
  despachar(abaId, { tipo: 'FinalizarTurno' })
  despachar(abaId, {
    tipo: 'RegistrarMensagemDeSistema',
    texto: 'Resposta interrompida pelo usuário.',
  })
  despacharAbas({ tipo: 'MarcarExecutando', id: undefined })
}
