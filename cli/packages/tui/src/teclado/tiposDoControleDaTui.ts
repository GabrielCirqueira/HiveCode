import type {
  BarramentoDeEventos,
  EstadoDaSincronizacaoWeb,
  ModoDeAnimacoes,
  ModoDeFerramentas,
  PedidoDeAprovacao,
  ResumoDeSessao,
} from '@hivecode/core'
import type {
  ControleDasConversasPorAba,
  CriadorDeAbaBackend,
  EnviadorDeEntradaPorAba,
} from '@tui/abas/useConversasPorAba'
import type { AmbienteDeCopia } from '@tui/areaDeTransferencia/construirSequenciaOsc52'
import type { LinhaDeAjudaDeAtalho } from '@tui/atalhos/mesclarMapaDeAtalhos'
import type { ComandoSugerivel } from '@tui/entrada/sugestoesDaEntrada'
import type { ControleDaEntrada, SugestorDeArquivos } from '@tui/entrada/useEntradaAvancada'
import type { ItemDeConversa } from '@tui/estado/TiposDaInterface'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { ItemDaPaleta } from '@tui/paleta/itensDaPaleta'
import type { PonteDeAprovacaoDaTui } from '@tui/teclado/useAprovacaoDaTui'
import type { ControleDoPainelLateral, FonteDoPainelLateral } from '@tui/teclado/usePainelLateral'
import type { ControleDeSobreposicoes } from '@tui/teclado/useSobreposicoes'
import type { CapacidadesDoTerminal, NomeDoTema, TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDaAplicacaoTui = {
  readonly barramento: BarramentoDeEventos
  readonly capacidades: CapacidadesDoTerminal
  readonly ambiente?: AmbienteDeCopia
  readonly provedorInicial: string
  readonly modeloInicial: string
  readonly tituloInicialDaSessao: string
  readonly abaInicialId: string
  readonly itensIniciais?: readonly ItemDeConversa[]
  readonly diretorioDoProjeto?: string
  readonly listarSessoes?: () => Promise<readonly ResumoDeSessao[]>
  readonly temaInicial?: NomeDoTema
  readonly aoSalvarTema?: (tema: NomeDoTema) => void
  readonly modoDeFerramentasInicial?: ModoDeFerramentas
  readonly animacoes?: ModoDeAnimacoes
  readonly limiteDePassos?: number
  readonly perfilWeb?: string
  readonly copiarAoSelecionar?: boolean
  readonly comandos?: readonly ComandoSugerivel[]
  readonly sugerirArquivos?: SugestorDeArquivos
  readonly atalhosPersonalizados?: unknown
  readonly fonteDoPainel?: FonteDoPainelLateral
  readonly ponteDeAprovacao?: PonteDeAprovacaoDaTui
  readonly obterAgoraEmMs?: () => number
  readonly obterEstadoDaWeb?: () => EstadoDaSincronizacaoWeb
  readonly aoEnviarEntrada: EnviadorDeEntradaPorAba
  readonly aoCriarAbaBackend: CriadorDeAbaBackend
  readonly aoEncerrar: () => void
}

export type ControleDaTui = {
  readonly conversa: ControleDasConversasPorAba
  readonly entrada: ControleDaEntrada
  readonly sobreposicoes: ControleDeSobreposicoes
  readonly painel: ControleDoPainelLateral
  readonly pedidoDeAprovacao: PedidoDeAprovacao | undefined
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
  readonly itensDaPaleta: readonly ItemDaPaleta[]
  readonly sessoesFiltradas: readonly ResumoDeSessao[]
  readonly ajudaDeAtalhos: readonly LinhaDeAjudaDeAtalho[]
  readonly copiarTexto: (texto: string) => void
  readonly modoDeAnimacoes: ModoDeAnimacoes
  readonly limiteDePassos: number
  readonly perfilWeb?: string
  readonly obterEstadoDaWeb?: () => EstadoDaSincronizacaoWeb
}
