import type { EventoDoAgente } from '@hivecode/core'
import type { AcaoDasAbas } from '@tui/abas/reduzirAbas'
import type { EnviadorDeEntradaPorAba } from '@tui/abas/tiposDasAbas'
import { aplicarResultadoDeEnvio } from '@tui/estado/aplicarResultadoDeEnvio'
import type { AcaoDaInterface } from '@tui/estado/EstadoDaInterface'

export type DependenciasDoEnvioDaAba = {
  readonly abaId: string
  readonly texto: string
  readonly exibicao?: string
  readonly aoEnviarEntrada: EnviadorDeEntradaPorAba
  readonly aoEncerrar: () => void
  readonly aoCopiarTexto?: (texto: string) => void
  readonly despachar: (abaId: string, acao: AcaoDaInterface) => void
  readonly despacharAbas: (acao: AcaoDasAbas) => void
  readonly registrarControlador: (abaId: string, controlador: AbortController) => void
  readonly limparControlador: (abaId: string, controlador: AbortController) => void
  readonly aindaExecutando: (abaId: string) => boolean
}

export function enviarEntradaDaAba(deps: DependenciasDoEnvioDaAba): void {
  const controlador = new AbortController()
  deps.registrarControlador(deps.abaId, controlador)
  deps.despacharAbas({ tipo: 'MarcarExecutando', id: deps.abaId })
  deps.despachar(deps.abaId, {
    tipo: 'EnviarEntradaDoUsuario',
    texto: deps.exibicao ?? deps.texto,
  })
  void deps
    .aoEnviarEntrada(deps.abaId, deps.texto, controlador.signal)
    .then((resultado) => {
      if (controlador.signal.aborted) {
        return
      }
      aplicarResultadoDeEnvio(
        resultado,
        (acao) => deps.despachar(deps.abaId, acao),
        deps.aoEncerrar,
      )
      if (resultado.tipo === 'continuar' && resultado.textoParaCopiar !== undefined) {
        deps.aoCopiarTexto?.(resultado.textoParaCopiar)
      }
      if (resultado.tipo === 'continuar' && resultado.tituloDaSessao) {
        deps.despacharAbas({
          tipo: 'DefinirTitulo',
          id: deps.abaId,
          titulo: resultado.tituloDaSessao,
        })
      }
    })
    .catch((erro: unknown) => {
      if (controlador.signal.aborted) {
        return
      }
      const mensagem = erro instanceof Error ? erro.message : String(erro)
      const evento: EventoDoAgente = { tipo: 'ErroOcorrido', mensagem }
      deps.despachar(deps.abaId, { tipo: 'AplicarEventoDoAgente', evento })
      deps.despachar(deps.abaId, { tipo: 'FinalizarTurno' })
    })
    .finally(() => {
      deps.limparControlador(deps.abaId, controlador)
      if (deps.aindaExecutando(deps.abaId)) {
        deps.despacharAbas({ tipo: 'MarcarExecutando', id: undefined })
      }
    })
}
