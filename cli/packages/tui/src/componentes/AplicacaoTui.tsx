import type { BarramentoDeEventos } from '@hivecode/core'
import { useKeyboard, useTerminalDimensions } from '@opentui/react'
import { AreaDeConversa } from '@tui/componentes/AreaDeConversa'
import { BarraDeStatus } from '@tui/componentes/BarraDeStatus'
import { CabecalhoTui } from '@tui/componentes/CabecalhoTui'
import { EntradaFixa } from '@tui/componentes/EntradaFixa'
import { type ResultadoDeEnvioDaTui, useEstadoDaConversa } from '@tui/estado/useEstadoDaConversa'
import { calcularLayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import { obterTema } from '@tui/temas/obterTema'
import type { CapacidadesDoTerminal, NomeDoTema } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDaAplicacaoTui = {
  readonly barramento: BarramentoDeEventos
  readonly capacidades: CapacidadesDoTerminal
  readonly provedorInicial: string
  readonly modeloInicial: string
  readonly tituloInicialDaSessao: string
  readonly temaInicial?: NomeDoTema
  readonly aoEnviarEntrada: (entrada: string) => Promise<ResultadoDeEnvioDaTui>
  readonly aoEncerrar: () => void
}

export function AplicacaoTui({
  barramento,
  capacidades,
  provedorInicial,
  modeloInicial,
  tituloInicialDaSessao,
  temaInicial,
  aoEnviarEntrada,
  aoEncerrar,
}: PropriedadesDaAplicacaoTui) {
  const dimensoes = useTerminalDimensions()
  const layout = calcularLayoutDoTerminal({
    largura: dimensoes.width || capacidades.largura,
    altura: dimensoes.height || capacidades.altura,
  })

  const { estado, enviarEntrada, alternarTema } = useEstadoDaConversa({
    barramento,
    provedorInicial,
    modeloInicial,
    tituloInicialDaSessao,
    nomeDoTemaInicial: temaInicial ?? capacidades.temaSugerido,
    aoEnviarEntrada,
    aoEncerrar,
  })

  useKeyboard((tecla) => {
    if (tecla.ctrl && tecla.name === 't') {
      alternarTema()
    } else if (tecla.ctrl && tecla.name === 'c') {
      aoEncerrar()
    }
  })

  const tema = obterTema(estado.nomeDoTema, capacidades)

  return (
    <box
      flexDirection="column"
      width={layout.largura}
      height={layout.altura}
      backgroundColor={tema.paleta.fundoPrincipal}
    >
      <CabecalhoTui tituloDaSessao={estado.tituloDaSessao} tema={tema} layout={layout} />
      <AreaDeConversa
        itens={estado.itens}
        textoEmStreaming={estado.textoEmStreaming}
        ocupado={estado.ocupado}
        tema={tema}
        layout={layout}
      />
      <EntradaFixa ocupado={estado.ocupado} tema={tema} layout={layout} aoEnviar={enviarEntrada} />
      <BarraDeStatus
        provedorAtivo={estado.provedorAtivo}
        modeloAtivo={estado.modeloAtivo}
        ocupado={estado.ocupado}
        {...(estado.ferramentaAtual !== undefined
          ? { ferramentaAtual: estado.ferramentaAtual }
          : {})}
        tema={tema}
        layout={layout}
      />
    </box>
  )
}
