import type { BarramentoDeEventos } from '@hivecode/core'
import {
  type AcaoDaInterface,
  criarEstadoInicialDaInterface,
  type EstadoDaInterface,
  type OpcoesIniciaisDaInterface,
  reduzirEstadoDaInterface,
} from '@tui/estado/EstadoDaInterface'
import type { NomeDoTema } from '@tui/temas/TemaDoHivecode'
import { useCallback, useEffect, useReducer } from 'react'

type ResultadoDeContinuacaoDaTui = {
  readonly tipo: 'continuar'
  readonly textoSistema?: string
  readonly respostaFinal?: string
  readonly limpar?: boolean
  readonly provedorAtivo?: string
  readonly modeloAtivo?: string
  readonly tituloDaSessao?: string
  readonly tema?: NomeDoTema
  readonly alternarTema?: boolean
}

export type ResultadoDeEnvioDaTui = ResultadoDeContinuacaoDaTui | { readonly tipo: 'encerrar' }

export type ParametrosDoHookDeConversa = OpcoesIniciaisDaInterface & {
  readonly barramento: BarramentoDeEventos
  readonly aoEnviarEntrada: (entrada: string) => Promise<ResultadoDeEnvioDaTui>
  readonly aoEncerrar: () => void
}

export type ControleDaConversa = {
  readonly estado: EstadoDaInterface
  readonly enviarEntrada: (entrada: string) => void
  readonly alternarTema: () => void
  readonly definirTema: (tema: NomeDoTema) => void
  readonly alternarModoDeDiff: () => void
}

function aplicarTemaEContexto(
  resultado: ResultadoDeContinuacaoDaTui,
  despachar: (acao: AcaoDaInterface) => void,
): void {
  if (resultado.tema !== undefined) {
    despachar({ tipo: 'DefinirTema', tema: resultado.tema })
  } else if (resultado.alternarTema) {
    despachar({ tipo: 'AlternarTema' })
  }
  const temContexto =
    resultado.provedorAtivo !== undefined ||
    resultado.modeloAtivo !== undefined ||
    resultado.tituloDaSessao !== undefined
  if (!temContexto) {
    return
  }
  despachar({
    tipo: 'AtualizarContexto',
    ...(resultado.provedorAtivo !== undefined ? { provedorAtivo: resultado.provedorAtivo } : {}),
    ...(resultado.modeloAtivo !== undefined ? { modeloAtivo: resultado.modeloAtivo } : {}),
    ...(resultado.tituloDaSessao !== undefined ? { tituloDaSessao: resultado.tituloDaSessao } : {}),
  })
}

function aplicarResultadoDeEnvio(
  resultado: ResultadoDeEnvioDaTui,
  despachar: (acao: AcaoDaInterface) => void,
  aoEncerrar: () => void,
): void {
  if (resultado.tipo === 'encerrar') {
    aoEncerrar()
    return
  }
  if (resultado.limpar) {
    despachar({ tipo: 'LimparConversa' })
  }
  aplicarTemaEContexto(resultado, despachar)
  if (resultado.respostaFinal !== undefined) {
    despachar({ tipo: 'RegistrarRespostaDoAssistente', texto: resultado.respostaFinal })
    return
  }
  if (resultado.textoSistema !== undefined) {
    despachar({ tipo: 'RegistrarMensagemDeSistema', texto: resultado.textoSistema })
    return
  }
  despachar({ tipo: 'FinalizarTurno' })
}

export function useEstadoDaConversa(parametros: ParametrosDoHookDeConversa): ControleDaConversa {
  const { barramento, aoEnviarEntrada, aoEncerrar } = parametros
  const [estado, despachar] = useReducer(reduzirEstadoDaInterface, parametros, (opcoes) =>
    criarEstadoInicialDaInterface(opcoes),
  )

  useEffect(() => {
    return barramento.inscrever((evento) => {
      despachar({ tipo: 'AplicarEventoDoAgente', evento })
    })
  }, [barramento])

  const enviarEntrada = useCallback(
    (textoBruto: string) => {
      const entrada = textoBruto.trim()
      if (entrada.length === 0) {
        return
      }
      despachar({ tipo: 'EnviarEntradaDoUsuario', texto: entrada })
      void aoEnviarEntrada(entrada)
        .then((resultado) => aplicarResultadoDeEnvio(resultado, despachar, aoEncerrar))
        .catch((erro: unknown) => {
          const mensagem = erro instanceof Error ? erro.message : String(erro)
          despachar({
            tipo: 'AplicarEventoDoAgente',
            evento: { tipo: 'ErroOcorrido', mensagem },
          })
          despachar({ tipo: 'FinalizarTurno' })
        })
    },
    [aoEnviarEntrada, aoEncerrar],
  )

  const alternarTema = useCallback(() => {
    despachar({ tipo: 'AlternarTema' })
  }, [])

  const definirTema = useCallback((tema: NomeDoTema) => {
    despachar({ tipo: 'DefinirTema', tema })
  }, [])

  const alternarModoDeDiff = useCallback(() => {
    despachar({ tipo: 'AlternarModoDeDiff' })
  }, [])

  return { estado, enviarEntrada, alternarTema, definirTema, alternarModoDeDiff }
}
