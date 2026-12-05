import { criarEstadoDaEntrada, type EstadoDaEntrada } from '@tui/entrada/EstadoDaEntrada'
import { type AcaoDaEntrada, reduzirEntrada } from '@tui/entrada/reduzirEntrada'
import {
  type ComandoSugerivel,
  detectarGatilhoDeSugestao,
  montarSugestoesDeArquivo,
  sugerirComandos,
} from '@tui/entrada/sugestoesDaEntrada'
import { useCallback, useEffect, useRef, useState } from 'react'

export type SugestorDeArquivos = (consulta: string) => Promise<readonly string[]>

export type ParametrosDaEntradaAvancada = {
  readonly comandos: readonly ComandoSugerivel[]
  readonly sugerirArquivos?: SugestorDeArquivos
}

export type ControleDaEntrada = {
  readonly estado: EstadoDaEntrada
  readonly obterEstado: () => EstadoDaEntrada
  readonly despachar: (acao: AcaoDaEntrada) => void
}

export function useEntradaAvancada(parametros: ParametrosDaEntradaAvancada): ControleDaEntrada {
  const { comandos, sugerirArquivos } = parametros
  const [estado, definirEstado] = useState(criarEstadoDaEntrada)
  const referencia = useRef(estado)
  const obterEstado = useCallback(() => referencia.current, [])
  const despachar = useCallback((acao: AcaoDaEntrada) => {
    referencia.current = reduzirEntrada(referencia.current, acao)
    definirEstado(referencia.current)
  }, [])

  useEffect(() => {
    const gatilho = detectarGatilhoDeSugestao(estado.texto, estado.cursor)
    if (!gatilho) {
      despachar({ tipo: 'FecharSugestoes' })
      return
    }
    if (gatilho.tipo === 'comando') {
      despachar({
        tipo: 'DefinirSugestoes',
        sugestoes: sugerirComandos(gatilho.consulta, comandos),
      })
      return
    }
    if (!sugerirArquivos) {
      return
    }
    let cancelado = false
    const temporizador = setTimeout(() => {
      void sugerirArquivos(gatilho.consulta)
        .then((caminhos) => {
          if (!cancelado) {
            despachar({ tipo: 'DefinirSugestoes', sugestoes: montarSugestoesDeArquivo(caminhos) })
          }
        })
        .catch(() => {
          if (!cancelado) {
            despachar({ tipo: 'FecharSugestoes' })
          }
        })
    }, 80)
    return () => {
      cancelado = true
      clearTimeout(temporizador)
    }
  }, [estado.texto, estado.cursor, comandos, sugerirArquivos, despachar])

  return { estado, obterEstado, despachar }
}
