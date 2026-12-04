import type { ScrollBoxRenderable } from '@opentui/core'
import { AreaDeConversa } from '@tui/componentes/AreaDeConversa'
import { BarraDeStatus } from '@tui/componentes/BarraDeStatus'
import { CabecalhoTui } from '@tui/componentes/CabecalhoTui'
import { EntradaFixa } from '@tui/componentes/EntradaFixa'
import { ListaDeSugestoes } from '@tui/componentes/ListaDeSugestoes'
import { PaletaDeComandos } from '@tui/componentes/PaletaDeComandos'
import { TelaDeAjuda } from '@tui/componentes/TelaDeAjuda'
import {
  type ControleDaTui,
  type PropriedadesDaAplicacaoTui,
  useControleDaTui,
} from '@tui/teclado/useControleDaTui'
import { type RefObject, useRef } from 'react'

export type { PropriedadesDaAplicacaoTui }

function SobreposicaoAtiva({ controle }: { readonly controle: ControleDaTui }) {
  const { sobreposicoes, tema, layout } = controle
  if (sobreposicoes.sobreposicao === 'paleta') {
    return (
      <PaletaDeComandos
        consulta={sobreposicoes.paleta.consulta}
        itens={controle.itensDaPaleta}
        indiceSelecionado={sobreposicoes.paleta.indice}
        tema={tema}
        layout={layout}
      />
    )
  }
  if (sobreposicoes.sobreposicao === 'ajuda') {
    return <TelaDeAjuda atalhos={controle.ajudaDeAtalhos} tema={tema} layout={layout} />
  }
  return null
}

function MolduraDaAplicacao({
  controle,
  referenciaRolagem,
}: {
  readonly controle: ControleDaTui
  readonly referenciaRolagem: RefObject<ScrollBoxRenderable | null>
}) {
  const { conversa, entrada, tema, layout } = controle
  const estado = conversa.estado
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
      {entrada.estado.sugestoes.length > 0 ? (
        <ListaDeSugestoes
          sugestoes={entrada.estado.sugestoes}
          indiceSelecionado={entrada.estado.indiceDaSugestao}
          tema={tema}
        />
      ) : null}
      <EntradaFixa estado={entrada.estado} ocupado={estado.ocupado} tema={tema} layout={layout} />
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
      <SobreposicaoAtiva controle={controle} />
    </box>
  )
}

export function AplicacaoTui(props: PropriedadesDaAplicacaoTui) {
  const referenciaRolagem = useRef<ScrollBoxRenderable | null>(null)
  const controle = useControleDaTui(props, referenciaRolagem)
  return <MolduraDaAplicacao controle={controle} referenciaRolagem={referenciaRolagem} />
}
