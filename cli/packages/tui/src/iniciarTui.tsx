import type { BarramentoDeEventos, ModoDeFerramentas } from '@hivecode/core'
import { createCliRenderer } from '@opentui/core'
import { createRoot } from '@opentui/react'
import type { CriadorDeAbaBackend, EnviadorDeEntradaPorAba } from '@tui/abas/useConversasPorAba'
import { AplicacaoTui } from '@tui/componentes/AplicacaoTui'
import type { ComandoSugerivel } from '@tui/entrada/sugestoesDaEntrada'
import type { SugestorDeArquivos } from '@tui/entrada/useEntradaAvancada'
import type { PonteDeAprovacaoDaTui } from '@tui/teclado/useAprovacaoDaTui'
import type { FonteDoPainelLateral } from '@tui/teclado/usePainelLateral'
import { detectarCapacidadesDoTerminal } from '@tui/temas/detectarTerminal'
import type { AmbienteDoTerminal, NomeDoTema } from '@tui/temas/TemaDoHivecode'

export type OpcoesParaIniciarTui = {
  readonly barramento: BarramentoDeEventos
  readonly ambiente: AmbienteDoTerminal
  readonly provedorInicial: string
  readonly modeloInicial: string
  readonly tituloInicialDaSessao: string
  readonly abaInicialId: string
  readonly temaInicial?: NomeDoTema
  readonly modoDeFerramentasInicial?: ModoDeFerramentas
  readonly copiarAoSelecionar?: boolean
  readonly mouse?: boolean
  readonly larguraInicial?: number
  readonly alturaInicial?: number
  readonly comandos?: readonly ComandoSugerivel[]
  readonly sugerirArquivos?: SugestorDeArquivos
  readonly atalhosPersonalizados?: unknown
  readonly fonteDoPainel?: FonteDoPainelLateral
  readonly ponteDeAprovacao?: PonteDeAprovacaoDaTui
  readonly obterAgoraEmMs?: () => number
  readonly aoRegistrarEncerramento?: (encerrar: () => void) => void
  readonly aoEnviarEntrada: EnviadorDeEntradaPorAba
  readonly aoCriarAbaBackend: CriadorDeAbaBackend
}

function montarPropsDaAplicacao(
  opcoes: OpcoesParaIniciarTui,
  capacidades: ReturnType<typeof detectarCapacidadesDoTerminal>,
  encerrar: () => void,
) {
  return {
    barramento: opcoes.barramento,
    capacidades,
    ambiente: opcoes.ambiente,
    provedorInicial: opcoes.provedorInicial,
    modeloInicial: opcoes.modeloInicial,
    tituloInicialDaSessao: opcoes.tituloInicialDaSessao,
    abaInicialId: opcoes.abaInicialId,
    ...(opcoes.temaInicial !== undefined ? { temaInicial: opcoes.temaInicial } : {}),
    ...(opcoes.modoDeFerramentasInicial !== undefined
      ? { modoDeFerramentasInicial: opcoes.modoDeFerramentasInicial }
      : {}),
    ...(opcoes.copiarAoSelecionar !== undefined
      ? { copiarAoSelecionar: opcoes.copiarAoSelecionar }
      : {}),
    ...(opcoes.comandos !== undefined ? { comandos: opcoes.comandos } : {}),
    ...(opcoes.sugerirArquivos !== undefined ? { sugerirArquivos: opcoes.sugerirArquivos } : {}),
    ...(opcoes.atalhosPersonalizados !== undefined
      ? { atalhosPersonalizados: opcoes.atalhosPersonalizados }
      : {}),
    ...(opcoes.fonteDoPainel !== undefined ? { fonteDoPainel: opcoes.fonteDoPainel } : {}),
    ...(opcoes.ponteDeAprovacao !== undefined ? { ponteDeAprovacao: opcoes.ponteDeAprovacao } : {}),
    ...(opcoes.obterAgoraEmMs !== undefined ? { obterAgoraEmMs: opcoes.obterAgoraEmMs } : {}),
    aoEnviarEntrada: opcoes.aoEnviarEntrada,
    aoCriarAbaBackend: opcoes.aoCriarAbaBackend,
    aoEncerrar: encerrar,
  }
}

export async function iniciarTui(opcoes: OpcoesParaIniciarTui): Promise<void> {
  const renderer = await createCliRenderer({
    exitOnCtrlC: false,
    useMouse: opcoes.mouse ?? true,
  })
  const capacidades = detectarCapacidadesDoTerminal(opcoes.ambiente, {
    ...(opcoes.larguraInicial !== undefined ? { largura: opcoes.larguraInicial } : {}),
    ...(opcoes.alturaInicial !== undefined ? { altura: opcoes.alturaInicial } : {}),
  })

  await new Promise<void>((resolver) => {
    let encerrada = false
    const encerrar = () => {
      if (encerrada) {
        return
      }
      encerrada = true
      renderer.destroy()
      resolver()
    }
    opcoes.aoRegistrarEncerramento?.(encerrar)
    createRoot(renderer).render(
      <AplicacaoTui {...montarPropsDaAplicacao(opcoes, capacidades, encerrar)} />,
    )
  })
}
