import type { BarramentoDeEventos } from '@hivecode/core'
import { createCliRenderer } from '@opentui/core'
import { createRoot } from '@opentui/react'
import { AplicacaoTui } from '@tui/componentes/AplicacaoTui'
import type { ResultadoDeEnvioDaTui } from '@tui/estado/useEstadoDaConversa'
import { detectarCapacidadesDoTerminal } from '@tui/temas/detectarTerminal'
import type { AmbienteDoTerminal, NomeDoTema } from '@tui/temas/TemaDoHivecode'

export type OpcoesParaIniciarTui = {
  readonly barramento: BarramentoDeEventos
  readonly ambiente: AmbienteDoTerminal
  readonly provedorInicial: string
  readonly modeloInicial: string
  readonly tituloInicialDaSessao: string
  readonly temaInicial?: NomeDoTema
  readonly larguraInicial?: number
  readonly alturaInicial?: number
  readonly aoEnviarEntrada: (entrada: string) => Promise<ResultadoDeEnvioDaTui>
}

export async function iniciarTui(opcoes: OpcoesParaIniciarTui): Promise<void> {
  const renderer = await createCliRenderer({ exitOnCtrlC: false })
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

    createRoot(renderer).render(
      <AplicacaoTui
        barramento={opcoes.barramento}
        capacidades={capacidades}
        provedorInicial={opcoes.provedorInicial}
        modeloInicial={opcoes.modeloInicial}
        tituloInicialDaSessao={opcoes.tituloInicialDaSessao}
        {...(opcoes.temaInicial !== undefined ? { temaInicial: opcoes.temaInicial } : {})}
        aoEnviarEntrada={opcoes.aoEnviarEntrada}
        aoEncerrar={encerrar}
      />,
    )
  })
}
