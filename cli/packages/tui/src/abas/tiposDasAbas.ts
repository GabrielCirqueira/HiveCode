import type { BarramentoDeEventos } from '@hivecode/core'
import type { EstadoDasAbas, ResumoDeAba } from '@tui/abas/EstadoDasAbas'
import type { ResultadoDeEnvioDaTui } from '@tui/estado/aplicarResultadoDeEnvio'
import type { EstadoDaInterface, OpcoesIniciaisDaInterface } from '@tui/estado/EstadoDaInterface'
import type { NomeDoTema } from '@tui/temas/TemaDoHivecode'

export type EnviadorDeEntradaPorAba = (
  abaId: string,
  entrada: string,
  sinal: AbortSignal,
) => Promise<ResultadoDeEnvioDaTui>

export type CriadorDeAbaBackend = () => { readonly id: string; readonly titulo: string }

export type ParametrosDasConversasPorAba = OpcoesIniciaisDaInterface & {
  readonly barramento: BarramentoDeEventos
  readonly abaInicialId: string
  readonly aoEnviarEntrada: EnviadorDeEntradaPorAba
  readonly aoCriarAbaBackend: CriadorDeAbaBackend
  readonly aoEncerrar: () => void
  readonly aoCopiarTexto?: (texto: string) => void
}

export type ControleDasConversasPorAba = {
  readonly estado: EstadoDaInterface
  readonly abas: EstadoDasAbas
  readonly resumos: readonly ResumoDeAba[]
  readonly enviarEntrada: (entrada: string, exibicao?: string) => void
  readonly interromper: () => void
  readonly registrarMensagemDeSistema: (texto: string) => void
  readonly alternarTema: () => void
  readonly definirTema: (tema: NomeDoTema) => void
  readonly alternarModoDeDiff: () => void
  readonly alternarDetalhesUltimoGrupo: () => void
  readonly alternarDetalhesTodosGrupos: () => void
  readonly armarSaida: (ateEmMs: number, aviso: string) => void
  readonly mostrarAvisoDeStatus: (texto: string, expiraEmMs: number) => void
  readonly criarAba: () => void
  readonly fecharAbaAtiva: () => void
  readonly abaSeguinte: () => void
  readonly abaAnterior: () => void
}
