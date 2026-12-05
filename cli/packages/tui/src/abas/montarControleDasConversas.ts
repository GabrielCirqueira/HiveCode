import {
  criarAbaNaConversa,
  fecharAbaNaConversa,
  interromperAba,
} from '@tui/abas/acoesDasConversas'
import type { EstadosPorAba } from '@tui/abas/criarEstadoInicialPorAba'
import { type EstadoDasAbas, listarResumosDasAbas } from '@tui/abas/EstadoDasAbas'
import type { AcaoDasAbas } from '@tui/abas/reduzirAbas'
import type {
  ControleDasConversasPorAba,
  ParametrosDasConversasPorAba,
} from '@tui/abas/tiposDasAbas'
import type { AcaoDaInterface, EstadoDaInterface } from '@tui/estado/EstadoDaInterface'
import type { Dispatch, MutableRefObject, SetStateAction } from 'react'

type NucleoParaControle = {
  readonly abas: EstadoDasAbas
  readonly abasRef: MutableRefObject<EstadoDasAbas>
  readonly estados: EstadosPorAba
  readonly estadoInicial: EstadoDaInterface
  readonly controladores: MutableRefObject<Record<string, AbortController | undefined>>
  readonly despachar: (abaId: string, acao: AcaoDaInterface) => void
  readonly despacharAbas: Dispatch<AcaoDasAbas>
  readonly definirEstados: Dispatch<SetStateAction<EstadosPorAba>>
}

export function montarControleDasConversas(
  parametros: ParametrosDasConversasPorAba,
  nucleo: NucleoParaControle,
  enviarEntrada: ControleDasConversasPorAba['enviarEntrada'],
): ControleDasConversasPorAba {
  const { abas, abasRef, estados, controladores, despachar, despacharAbas, definirEstados } = nucleo
  const mutadores = { definirEstados, despacharAbas }
  return {
    estado: estados[abas.ativaId] ?? nucleo.estadoInicial,
    abas,
    resumos: listarResumosDasAbas(
      abas,
      Object.fromEntries(Object.entries(estados).map(([id, estado]) => [id, estado.ocupado])),
    ),
    enviarEntrada,
    interromper: () =>
      interromperAba(abasRef.current, controladores.current, despachar, despacharAbas),
    registrarMensagemDeSistema: (texto) =>
      despachar(abas.ativaId, { tipo: 'RegistrarMensagemDeSistema', texto }),
    alternarTema: () => despachar(abas.ativaId, { tipo: 'AlternarTema' }),
    definirTema: (tema) => despachar(abas.ativaId, { tipo: 'DefinirTema', tema }),
    alternarModoDeDiff: () => despachar(abas.ativaId, { tipo: 'AlternarModoDeDiff' }),
    alternarDetalhesUltimoGrupo: () =>
      despachar(abas.ativaId, { tipo: 'AlternarDetalhesUltimoGrupo' }),
    alternarDetalhesTodosGrupos: () =>
      despachar(abas.ativaId, { tipo: 'AlternarDetalhesTodosGrupos' }),
    armarSaida: (ateEmMs, aviso) => despachar(abas.ativaId, { tipo: 'ArmarSaida', ateEmMs, aviso }),
    mostrarAvisoDeStatus: (texto, expiraEmMs) =>
      despachar(abas.ativaId, { tipo: 'MostrarAvisoDeStatus', texto, expiraEmMs }),
    criarAba: () =>
      criarAbaNaConversa(parametros, estados[abasRef.current.ativaId]?.nomeDoTema, mutadores),
    fecharAbaAtiva: () =>
      fecharAbaNaConversa(parametros, abasRef.current, controladores.current, mutadores),
    abaSeguinte: () => despacharAbas({ tipo: 'Seguinte' }),
    abaAnterior: () => despacharAbas({ tipo: 'Anterior' }),
  }
}
