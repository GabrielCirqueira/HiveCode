import type { EventoDoAgente } from '@hivecode/core'
import { criarEstadoInicialPorAba, type EstadosPorAba } from '@tui/abas/criarEstadoInicialPorAba'
import { criarEstadoDasAbas } from '@tui/abas/EstadoDasAbas'
import { enviarEntradaDaAba } from '@tui/abas/enviarEntradaDaAba'
import { montarControleDasConversas } from '@tui/abas/montarControleDasConversas'
import { reduzirAbas } from '@tui/abas/reduzirAbas'
import type {
  ControleDasConversasPorAba,
  CriadorDeAbaBackend,
  EnviadorDeEntradaPorAba,
  ParametrosDasConversasPorAba,
} from '@tui/abas/tiposDasAbas'
import { type AcaoDaInterface, reduzirEstadoDaInterface } from '@tui/estado/EstadoDaInterface'
import { useCallback, useEffect, useReducer, useRef, useState } from 'react'

export type {
  ControleDasConversasPorAba,
  CriadorDeAbaBackend,
  EnviadorDeEntradaPorAba,
  ParametrosDasConversasPorAba,
}

function despacharNaAba(
  estados: EstadosPorAba,
  abaId: string,
  acao: AcaoDaInterface,
): EstadosPorAba {
  const atual = estados[abaId]
  if (!atual) {
    return estados
  }
  return { ...estados, [abaId]: reduzirEstadoDaInterface(atual, acao) }
}

function useNucleoDasAbas(parametros: ParametrosDasConversasPorAba) {
  const estadoInicial = criarEstadoInicialPorAba(parametros, parametros.tituloInicialDaSessao)
  const [abas, despacharAbas] = useReducer(reduzirAbas, undefined, () =>
    criarEstadoDasAbas(parametros.abaInicialId, parametros.tituloInicialDaSessao),
  )
  const [estados, definirEstados] = useState<EstadosPorAba>({
    [parametros.abaInicialId]: estadoInicial,
  })
  const controladores = useRef<Record<string, AbortController | undefined>>({})
  const abasRef = useRef(abas)
  abasRef.current = abas
  const despachar = useCallback((abaId: string, acao: AcaoDaInterface) => {
    definirEstados((atuais) => despacharNaAba(atuais, abaId, acao))
  }, [])
  useEffect(() => {
    return parametros.barramento.inscrever((evento: EventoDoAgente) => {
      const alvo = abasRef.current.executandoId ?? abasRef.current.ativaId
      despachar(alvo, { tipo: 'AplicarEventoDoAgente', evento })
    })
  }, [parametros.barramento, despachar])
  return {
    abas,
    abasRef,
    estados,
    definirEstados,
    despacharAbas,
    despachar,
    controladores,
    estadoInicial,
  }
}

export function useConversasPorAba(
  parametros: ParametrosDasConversasPorAba,
): ControleDasConversasPorAba {
  const nucleo = useNucleoDasAbas(parametros)
  const { abasRef, estados, despacharAbas, despachar, controladores } = nucleo
  const enviarEntrada = useCallback(
    (entrada: string, exibicao?: string) => {
      const texto = entrada.trim()
      const abaId = abasRef.current.ativaId
      if (texto.length === 0 || estados[abaId]?.ocupado || abasRef.current.executandoId) {
        return
      }
      enviarEntradaDaAba({
        abaId,
        texto,
        ...(exibicao !== undefined ? { exibicao } : {}),
        aoEnviarEntrada: parametros.aoEnviarEntrada,
        aoEncerrar: parametros.aoEncerrar,
        ...(parametros.aoCopiarTexto ? { aoCopiarTexto: parametros.aoCopiarTexto } : {}),
        despachar,
        despacharAbas,
        registrarControlador: (id, controlador) => {
          controladores.current[id] = controlador
        },
        limparControlador: (id, controlador) => {
          if (controladores.current[id] === controlador) {
            controladores.current[id] = undefined
          }
        },
        aindaExecutando: (id) => abasRef.current.executandoId === id,
      })
    },
    [abasRef, controladores, despachar, despacharAbas, estados, parametros],
  )
  return montarControleDasConversas(parametros, nucleo, enviarEntrada)
}
