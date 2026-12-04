import type { BarramentoDeEventos } from '@hivecode/core'
import type { KeyEvent, ScrollBoxRenderable } from '@opentui/core'
import { useKeyboard, useTerminalDimensions } from '@opentui/react'
import { AreaDeConversa } from '@tui/componentes/AreaDeConversa'
import { BarraDeStatus } from '@tui/componentes/BarraDeStatus'
import { CabecalhoTui } from '@tui/componentes/CabecalhoTui'
import { EntradaFixa } from '@tui/componentes/EntradaFixa'
import type { EstadoDaInterface } from '@tui/estado/EstadoDaInterface'
import { type ResultadoDeEnvioDaTui, useEstadoDaConversa } from '@tui/estado/useEstadoDaConversa'
import {
  calcularLayoutDoTerminal,
  type LayoutDoTerminal,
} from '@tui/layout/calcularLayoutDoTerminal'
import { obterTema } from '@tui/temas/obterTema'
import type { CapacidadesDoTerminal, NomeDoTema, TemaDoHivecode } from '@tui/temas/TemaDoHivecode'
import { type RefObject, useRef } from 'react'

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

type AcoesDeTecladoDaTui = {
  readonly alternarTema: () => void
  readonly alternarModoDeDiff: () => void
  readonly aoEncerrar: () => void
  readonly rolar: (delta: number) => void
}

const PASSO_ROLAGEM_PAGINA = 6

function tratarTeclaGlobal(tecla: KeyEvent, acoes: AcoesDeTecladoDaTui): void {
  if (tecla.ctrl && tecla.name === 't') {
    acoes.alternarTema()
    return
  }
  if (tecla.ctrl && tecla.name === 'd') {
    acoes.alternarModoDeDiff()
    return
  }
  if (tecla.ctrl && tecla.name === 'c') {
    acoes.aoEncerrar()
    return
  }
  if (tecla.name === 'pageup') {
    acoes.rolar(-PASSO_ROLAGEM_PAGINA)
    return
  }
  if (tecla.name === 'pagedown') {
    acoes.rolar(PASSO_ROLAGEM_PAGINA)
  }
}

function MolduraDaAplicacao({
  estado,
  tema,
  layout,
  referenciaRolagem,
  enviarEntrada,
}: {
  readonly estado: EstadoDaInterface
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
  readonly referenciaRolagem: RefObject<ScrollBoxRenderable | null>
  readonly enviarEntrada: (entrada: string) => void
}) {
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
        alteracoesDeArquivos={estado.alteracoesDeArquivos}
        modoDeDiff={estado.modoDeDiff}
        textoEmStreaming={estado.textoEmStreaming}
        ocupado={estado.ocupado}
        tema={tema}
        layout={layout}
        referenciaRolagem={referenciaRolagem}
      />
      <EntradaFixa ocupado={estado.ocupado} tema={tema} layout={layout} aoEnviar={enviarEntrada} />
      <BarraDeStatus
        provedorAtivo={estado.provedorAtivo}
        modeloAtivo={estado.modeloAtivo}
        ocupado={estado.ocupado}
        modoDeDiff={estado.modoDeDiff}
        {...(estado.ferramentaAtual !== undefined
          ? { ferramentaAtual: estado.ferramentaAtual }
          : {})}
        tema={tema}
        layout={layout}
      />
    </box>
  )
}

export function AplicacaoTui(props: PropriedadesDaAplicacaoTui) {
  const referenciaRolagem = useRef<ScrollBoxRenderable | null>(null)
  const dimensoes = useTerminalDimensions()
  const layout = calcularLayoutDoTerminal({
    largura: dimensoes.width || props.capacidades.largura,
    altura: dimensoes.height || props.capacidades.altura,
  })
  const { estado, enviarEntrada, alternarTema, alternarModoDeDiff } = useEstadoDaConversa({
    barramento: props.barramento,
    provedorInicial: props.provedorInicial,
    modeloInicial: props.modeloInicial,
    tituloInicialDaSessao: props.tituloInicialDaSessao,
    nomeDoTemaInicial: props.temaInicial ?? props.capacidades.temaSugerido,
    aoEnviarEntrada: props.aoEnviarEntrada,
    aoEncerrar: props.aoEncerrar,
  })

  useKeyboard((tecla) =>
    tratarTeclaGlobal(tecla, {
      alternarTema,
      alternarModoDeDiff,
      aoEncerrar: props.aoEncerrar,
      rolar: (delta) => referenciaRolagem.current?.scrollBy(delta),
    }),
  )

  return (
    <MolduraDaAplicacao
      estado={estado}
      tema={obterTema(estado.nomeDoTema, props.capacidades)}
      layout={layout}
      referenciaRolagem={referenciaRolagem}
      enviarEntrada={enviarEntrada}
    />
  )
}
