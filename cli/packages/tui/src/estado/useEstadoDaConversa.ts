import type { BarramentoDeEventos } from '@hivecode/core'
import {
  aplicarResultadoDeEnvio,
  type ResultadoDeEnvioDaTui,
} from '@tui/estado/aplicarResultadoDeEnvio'
import {
  type AcaoDaInterface,
  criarEstadoInicialDaInterface,
  type EstadoDaInterface,
  type OpcoesIniciaisDaInterface,
  reduzirEstadoDaInterface,
} from '@tui/estado/EstadoDaInterface'
import type { NomeDoTema } from '@tui/temas/TemaDoHivecode'
import { type Dispatch, useCallback, useEffect, useReducer, useRef } from 'react'

export type { ResultadoDeEnvioDaTui }

export type EnviadorDeEntrada = (
  entrada: string,
  sinal: AbortSignal,
) => Promise<ResultadoDeEnvioDaTui>

export type ParametrosDoHookDeConversa = OpcoesIniciaisDaInterface & {
  readonly barramento: BarramentoDeEventos
  readonly aoEnviarEntrada: EnviadorDeEntrada
  readonly aoEncerrar: () => void
}

export type ControleDaConversa = {
  readonly estado: EstadoDaInterface
  readonly enviarEntrada: (entrada: string, exibicao?: string) => void
  readonly interromper: () => void
  readonly registrarMensagemDeSistema: (texto: string) => void
  readonly alternarTema: () => void
  readonly definirTema: (tema: NomeDoTema) => void
  readonly alternarModoDeDiff: () => void
}

function registrarFalhaDoEnvio(erro: unknown, despachar: Dispatch<AcaoDaInterface>): void {
  const mensagem = erro instanceof Error ? erro.message : String(erro)
  despachar({ tipo: 'AplicarEventoDoAgente', evento: { tipo: 'ErroOcorrido', mensagem } })
  despachar({ tipo: 'FinalizarTurno' })
}

function useEnvioDaConversa(
  parametros: ParametrosDoHookDeConversa,
  despachar: Dispatch<AcaoDaInterface>,
): Pick<ControleDaConversa, 'enviarEntrada' | 'interromper'> {
  const { aoEnviarEntrada, aoEncerrar } = parametros
  const controladorAtual = useRef<AbortController | null>(null)

  const enviarEntrada = useCallback(
    (entrada: string, exibicao?: string) => {
      const texto = entrada.trim()
      if (texto.length === 0) {
        return
      }
      const controlador = new AbortController()
      controladorAtual.current = controlador
      despachar({ tipo: 'EnviarEntradaDoUsuario', texto: exibicao ?? texto })
      void aoEnviarEntrada(texto, controlador.signal)
        .then((resultado) => {
          if (!controlador.signal.aborted) {
            aplicarResultadoDeEnvio(resultado, despachar, aoEncerrar)
          }
        })
        .catch((erro: unknown) => {
          if (!controlador.signal.aborted) {
            registrarFalhaDoEnvio(erro, despachar)
          }
        })
        .finally(() => {
          if (controladorAtual.current === controlador) {
            controladorAtual.current = null
          }
        })
    },
    [aoEnviarEntrada, aoEncerrar, despachar],
  )

  const interromper = useCallback(() => {
    const controlador = controladorAtual.current
    if (!controlador || controlador.signal.aborted) {
      return
    }
    controlador.abort()
    despachar({ tipo: 'FinalizarTurno' })
    despachar({ tipo: 'RegistrarMensagemDeSistema', texto: 'Resposta interrompida pelo usuário.' })
  }, [despachar])

  return { enviarEntrada, interromper }
}

export function useEstadoDaConversa(parametros: ParametrosDoHookDeConversa): ControleDaConversa {
  const { barramento } = parametros
  const [estado, despachar] = useReducer(reduzirEstadoDaInterface, parametros, (opcoes) =>
    criarEstadoInicialDaInterface(opcoes),
  )

  useEffect(() => {
    return barramento.inscrever((evento) => {
      despachar({ tipo: 'AplicarEventoDoAgente', evento })
    })
  }, [barramento])

  const envio = useEnvioDaConversa(parametros, despachar)
  const alternarTema = useCallback(() => despachar({ tipo: 'AlternarTema' }), [])
  const alternarModoDeDiff = useCallback(() => despachar({ tipo: 'AlternarModoDeDiff' }), [])
  const definirTema = useCallback(
    (tema: NomeDoTema) => despachar({ tipo: 'DefinirTema', tema }),
    [],
  )
  const registrarMensagemDeSistema = useCallback(
    (texto: string) => despachar({ tipo: 'RegistrarMensagemDeSistema', texto }),
    [],
  )

  return {
    estado,
    ...envio,
    registrarMensagemDeSistema,
    alternarTema,
    definirTema,
    alternarModoDeDiff,
  }
}
