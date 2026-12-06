import type {
  BarramentoDeEventos,
  EstadoDaSincronizacaoWeb,
  ModoDeAnimacoes,
  ModoDeFerramentas,
  ResumoDeSessao,
} from '@hivecode/core'
import { createCliRenderer } from '@opentui/core'
import { createRoot } from '@opentui/react'
import type { CriadorDeAbaBackend, EnviadorDeEntradaPorAba } from '@tui/abas/useConversasPorAba'
import type { IoDeAbertura } from '@tui/abertura/IoDeAbertura'
import { TelaDeAbertura } from '@tui/abertura/TelaDeAbertura'
import { AplicacaoTui } from '@tui/componentes/AplicacaoTui'
import type { ComandoSugerivel } from '@tui/entrada/sugestoesDaEntrada'
import type { SugestorDeArquivos } from '@tui/entrada/useEntradaAvancada'
import type { ItemDeConversa } from '@tui/estado/TiposDaInterface'
import type { PonteDeAprovacaoDaTui } from '@tui/teclado/useAprovacaoDaTui'
import type { FonteDoPainelLateral } from '@tui/teclado/usePainelLateral'
import { detectarCapacidadesDoTerminal } from '@tui/temas/detectarTerminal'
import { obterTema } from '@tui/temas/obterTema'
import type { AmbienteDoTerminal, NomeDoTema } from '@tui/temas/TemaDoHivecode'
import { useState } from 'react'

export type OpcoesParaIniciarTui = {
  readonly barramento: BarramentoDeEventos
  readonly ambiente: AmbienteDoTerminal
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
  readonly obterEstadoDaWeb?: () => EstadoDaSincronizacaoWeb
  readonly aoRegistrarEncerramento?: (encerrar: () => void) => void
  readonly aoEnviarEntrada: EnviadorDeEntradaPorAba
  readonly aoCriarAbaBackend: CriadorDeAbaBackend
}

export type AberturaDaTui = {
  readonly conduzirAbertura: (io: IoDeAbertura) => Promise<OpcoesParaIniciarTui | null>
  readonly ambiente: AmbienteDoTerminal
  readonly temaInicial?: NomeDoTema
  readonly mouse?: boolean
  readonly larguraInicial?: number
  readonly alturaInicial?: number
  readonly registrarEncerramento?: (encerrar: () => void) => void
}

function montarPropsDaAplicacao(
  opcoes: OpcoesParaIniciarTui,
  capacidades: ReturnType<typeof detectarCapacidadesDoTerminal>,
  encerrar: () => void,
) {
  const {
    larguraInicial: _l,
    alturaInicial: _a,
    mouse: _m,
    aoRegistrarEncerramento: _r,
    ...restante
  } = opcoes
  return {
    ...restante,
    capacidades,
    aoEncerrar: encerrar,
  }
}

function ehAbertura(opcoes: OpcoesParaIniciarTui | AberturaDaTui): opcoes is AberturaDaTui {
  return 'conduzirAbertura' in opcoes
}

function RaizDaTui({
  opcoes,
  capacidades,
  encerrar,
}: {
  readonly opcoes: OpcoesParaIniciarTui | AberturaDaTui
  readonly capacidades: ReturnType<typeof detectarCapacidadesDoTerminal>
  readonly encerrar: () => void
}) {
  const [pronta, definirPronta] = useState<OpcoesParaIniciarTui | null>(
    ehAbertura(opcoes) ? null : opcoes,
  )
  if (!pronta && ehAbertura(opcoes)) {
    return (
      <TelaDeAbertura
        tema={obterTema(opcoes.temaInicial ?? capacidades.temaSugerido, capacidades)}
        largura={capacidades.largura}
        altura={capacidades.altura}
        executar={opcoes.conduzirAbertura}
        aoPronto={definirPronta}
        aoCancelar={encerrar}
      />
    )
  }
  if (!pronta) {
    return null
  }
  return <AplicacaoTui {...montarPropsDaAplicacao(pronta, capacidades, encerrar)} />
}

export async function iniciarTui(opcoes: OpcoesParaIniciarTui | AberturaDaTui): Promise<void> {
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
    if (ehAbertura(opcoes)) {
      opcoes.registrarEncerramento?.(encerrar)
    } else {
      opcoes.aoRegistrarEncerramento?.(encerrar)
    }
    createRoot(renderer).render(
      <RaizDaTui opcoes={opcoes} capacidades={capacidades} encerrar={encerrar} />,
    )
  })
}
