import type { ScrollBoxRenderable } from '@opentui/core'
import { AreaDeConversa } from '@tui/componentes/AreaDeConversa'
import { BarraDeAbas } from '@tui/componentes/BarraDeAbas'
import { BarraDeStatus } from '@tui/componentes/BarraDeStatus'
import { CabecalhoTui } from '@tui/componentes/CabecalhoTui'
import { DialogoDeAprovacao } from '@tui/componentes/DialogoDeAprovacao'
import { EntradaFixa } from '@tui/componentes/EntradaFixa'
import { LinhaDeAtividade } from '@tui/componentes/LinhaDeAtividade'
import { ListaDeSugestoes } from '@tui/componentes/ListaDeSugestoes'
import { PainelLateral } from '@tui/componentes/PainelLateral'
import { PaletaDeComandos } from '@tui/componentes/PaletaDeComandos'
import { SeletorDeSessoes } from '@tui/componentes/SeletorDeSessoes'
import { TelaDeAjuda } from '@tui/componentes/TelaDeAjuda'
import { useEstadoDaWeb } from '@tui/sincronizacao/useEstadoDaWeb'
import {
  type ControleDaTui,
  type PropriedadesDaAplicacaoTui,
  useControleDaTui,
} from '@tui/teclado/useControleDaTui'
import { type RefObject, useRef } from 'react'

export type { PropriedadesDaAplicacaoTui }

function SobreposicaoAtiva({ controle }: { readonly controle: ControleDaTui }) {
  const { sobreposicoes, tema, layout, pedidoDeAprovacao } = controle
  if (pedidoDeAprovacao) {
    return null
  }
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
  if (sobreposicoes.sobreposicao === 'sessoes') {
    return (
      <SeletorDeSessoes
        consulta={sobreposicoes.seletorDeSessoes.consulta}
        somenteDiretorioAtual={sobreposicoes.seletorDeSessoes.somenteDiretorioAtual}
        sessoes={controle.sessoesFiltradas}
        indiceSelecionado={sobreposicoes.seletorDeSessoes.indice}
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

function AreaCentral({
  controle,
  referenciaRolagem,
}: {
  readonly controle: ControleDaTui
  readonly referenciaRolagem: RefObject<ScrollBoxRenderable | null>
}) {
  const { conversa, tema, layout, painel } = controle
  const estado = conversa.estado
  return (
    <box
      flexDirection="row"
      flexGrow={1}
      flexShrink={1}
      minHeight={2}
      height={layout.alturaConversa}
      width={layout.largura}
    >
      <AreaDeConversa
        itens={estado.itens}
        alteracoesDeArquivos={estado.alteracoesDeArquivos}
        modoDeDiff={estado.modoDeDiff}
        textoEmStreaming={estado.textoEmStreaming}
        ocupado={estado.ocupado}
        tema={tema}
        layout={layout}
        referenciaRolagem={referenciaRolagem}
        aoCopiarCodigo={controle.copiarTexto}
      />
      {layout.painelVisivel ? (
        <PainelLateral
          provedores={painel.provedores}
          usos={painel.usos}
          arquivos={estado.alteracoesDeArquivos}
          provedorAtivo={estado.provedorAtivo}
          tema={tema}
          layout={layout}
        />
      ) : null}
    </box>
  )
}

function BarraDeStatusDaTui({ controle }: { readonly controle: ControleDaTui }) {
  const { conversa, tema, layout, painel } = controle
  const estado = conversa.estado
  const rotuloDaWeb = useEstadoDaWeb(controle.obterEstadoDaWeb)
  return (
    <BarraDeStatus
      provedorAtivo={estado.provedorAtivo}
      modeloAtivo={estado.modeloAtivo}
      ocupado={estado.ocupado}
      modoDeDiff={estado.modoDeDiff}
      painelAberto={painel.aberto}
      {...(estado.ferramentaAtual !== undefined ? { ferramentaAtual: estado.ferramentaAtual } : {})}
      {...(estado.avisoDeStatus !== undefined ? { avisoDeStatus: estado.avisoDeStatus } : {})}
      modoDeAnimacoes={controle.modoDeAnimacoes}
      {...(controle.perfilWeb !== undefined ? { perfilWeb: controle.perfilWeb } : {})}
      {...(rotuloDaWeb ? { rotuloDaWeb } : {})}
      tema={tema}
      layout={layout}
    />
  )
}

function RodapeInterativo({ controle }: { readonly controle: ControleDaTui }) {
  const { conversa, entrada, tema, layout } = controle
  return (
    <>
      <LinhaDeAtividade
        {...(conversa.estado.atividade ? { atividade: conversa.estado.atividade } : {})}
        {...(conversa.estado.turnoIniciadoEmMs !== undefined
          ? { turnoIniciadoEmMs: conversa.estado.turnoIniciadoEmMs }
          : {})}
        ocupado={conversa.estado.ocupado}
        aguardandoAprovacao={controle.pedidoDeAprovacao !== undefined}
        modoDeAnimacoes={controle.modoDeAnimacoes}
        tokensEstimados={conversa.estado.tokensNoTurno}
        passoAtual={conversa.estado.passoAtual}
        limiteDePassos={controle.limiteDePassos}
        tema={tema}
      />
      {controle.pedidoDeAprovacao ? (
        <DialogoDeAprovacao
          pedido={controle.pedidoDeAprovacao}
          tema={tema}
          largura={layout.largura}
        />
      ) : null}
      {entrada.estado.sugestoes.length > 0 ? (
        <ListaDeSugestoes
          sugestoes={entrada.estado.sugestoes}
          indiceSelecionado={entrada.estado.indiceDaSugestao}
          tema={tema}
        />
      ) : null}
      <EntradaFixa
        estado={entrada.estado}
        ocupado={conversa.estado.ocupado}
        aguardandoAprovacao={controle.pedidoDeAprovacao !== undefined}
        tema={tema}
        layout={layout}
      />
      <BarraDeStatusDaTui controle={controle} />
    </>
  )
}

function MolduraDaAplicacao({
  controle,
  referenciaRolagem,
}: {
  readonly controle: ControleDaTui
  readonly referenciaRolagem: RefObject<ScrollBoxRenderable | null>
}) {
  const { conversa, tema, layout } = controle
  return (
    <box
      flexDirection="column"
      width={layout.largura}
      height={layout.altura}
      backgroundColor={tema.paleta.fundoPrincipal}
    >
      <CabecalhoTui
        tituloDaSessao={conversa.estado.tituloDaSessao}
        provedorAtivo={conversa.estado.provedorAtivo}
        modeloAtivo={conversa.estado.modeloAtivo}
        tema={tema}
        layout={layout}
      />
      <BarraDeAbas
        abas={conversa.resumos}
        ativaId={conversa.abas.ativaId}
        tema={tema}
        layout={layout}
      />
      <AreaCentral controle={controle} referenciaRolagem={referenciaRolagem} />
      <RodapeInterativo controle={controle} />
      <SobreposicaoAtiva controle={controle} />
    </box>
  )
}

export function AplicacaoTui(props: PropriedadesDaAplicacaoTui) {
  const referenciaRolagem = useRef<ScrollBoxRenderable | null>(null)
  const controle = useControleDaTui(props, referenciaRolagem)
  return <MolduraDaAplicacao controle={controle} referenciaRolagem={referenciaRolagem} />
}
