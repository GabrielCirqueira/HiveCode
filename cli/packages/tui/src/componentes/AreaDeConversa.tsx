import type { ScrollBoxRenderable } from '@opentui/core'
import { ConteudoMarkdown } from '@tui/componentes/ConteudoMarkdown'
import { GrupoRecolhido } from '@tui/componentes/GrupoRecolhido'
import { ResumoDeEdicoes } from '@tui/componentes/ResumoDeEdicoes'
import { VisualizadorDeDiff } from '@tui/componentes/VisualizadorDeDiff'
import type { AlteracaoVisualDeArquivo, ModoDeDiff } from '@tui/diff/gerarDiffDeArquivo'
import type { ItemDeConversa, TipoDeItemDeConversa } from '@tui/estado/EstadoDaInterface'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'
import type { RefObject } from 'react'

export type PropriedadesDaAreaDeConversa = {
  readonly itens: readonly ItemDeConversa[]
  readonly alteracoesDeArquivos: readonly AlteracaoVisualDeArquivo[]
  readonly modoDeDiff: ModoDeDiff
  readonly textoEmStreaming: string
  readonly ocupado: boolean
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
  readonly referenciaRolagem?: RefObject<ScrollBoxRenderable | null>
  readonly aoCopiarCodigo?: (texto: string) => void
}

type EstiloDeItem = {
  readonly rotulo: string
  readonly corRotulo: string
  readonly corTexto: string
  readonly fundo: string
}

function obterEstiloDoItem(tipo: TipoDeItemDeConversa, tema: TemaDoHivecode): EstiloDeItem {
  const { paleta, icones } = tema
  switch (tipo) {
    case 'usuario':
      return {
        rotulo: `${icones.usuario} Você`,
        corRotulo: paleta.usuario,
        corTexto: paleta.textoPrincipal,
        fundo: paleta.fundoElevado,
      }
    case 'assistente':
      return {
        rotulo: `${icones.assistente} Hivecode`,
        corRotulo: paleta.melBrilho,
        corTexto: paleta.assistente,
        fundo: paleta.fundoSuperficie,
      }
    case 'ferramenta':
    case 'grupo_ferramentas':
    case 'diff':
      return {
        rotulo: `${icones.ferramenta} Ferramenta`,
        corRotulo: paleta.ferramenta,
        corTexto: paleta.textoSecundario,
        fundo: paleta.fundoPrincipal,
      }
    case 'erro':
      return {
        rotulo: `${icones.erro} Erro`,
        corRotulo: paleta.erro,
        corTexto: paleta.erro,
        fundo: paleta.fundoSuperficie,
      }
    case 'sistema':
      return {
        rotulo: `${icones.marca} Sistema`,
        corRotulo: paleta.mel,
        corTexto: paleta.textoSecundario,
        fundo: paleta.fundoPrincipal,
      }
  }
}

function BlocoDeBoasVindas({ tema }: { readonly tema: TemaDoHivecode }) {
  const { paleta, icones } = tema
  return (
    <box flexDirection="column" padding={1} backgroundColor={paleta.fundoSuperficie}>
      <text fg={paleta.melBrilho}>
        <strong>{icones.marca} Bem-vindo ao Hivecode</strong>
      </text>
      <text fg={paleta.textoSecundario}>
        Digite sua mensagem abaixo, use @arquivo para anexar contexto ou /ajuda para comandos.
      </text>
    </box>
  )
}

function CartaoDeItem({
  item,
  modoDeDiff,
  largura,
  tema,
  aoCopiarCodigo,
}: {
  readonly item: ItemDeConversa
  readonly modoDeDiff: ModoDeDiff
  readonly largura: number
  readonly tema: TemaDoHivecode
  readonly aoCopiarCodigo?: (texto: string) => void
}) {
  if (item.tipo === 'grupo_ferramentas' && item.grupo) {
    return <GrupoRecolhido grupo={item.grupo} tema={tema} />
  }
  if (item.tipo === 'diff' && item.alteracao) {
    return (
      <VisualizadorDeDiff
        alteracao={item.alteracao}
        modo={modoDeDiff}
        larguraDisponivel={largura}
        tema={tema}
      />
    )
  }
  const estilo = obterEstiloDoItem(item.tipo, tema)
  return (
    <box
      flexDirection="column"
      paddingLeft={1}
      paddingRight={1}
      marginBottom={1}
      backgroundColor={estilo.fundo}
    >
      <text fg={estilo.corRotulo}>
        <strong>{estilo.rotulo}</strong>
      </text>
      {item.tipo === 'assistente' ? (
        <ConteudoMarkdown
          conteudo={item.texto}
          tema={tema}
          {...(aoCopiarCodigo ? { aoCopiarCodigo } : {})}
        />
      ) : (
        <text fg={estilo.corTexto}>{item.texto}</text>
      )}
    </box>
  )
}

export function AreaDeConversa({
  itens,
  alteracoesDeArquivos,
  modoDeDiff,
  textoEmStreaming,
  ocupado,
  tema,
  layout,
  referenciaRolagem,
  aoCopiarCodigo,
}: PropriedadesDaAreaDeConversa) {
  const { paleta, icones } = tema
  const vazio = itens.length === 0 && !ocupado && textoEmStreaming.length === 0

  return (
    <scrollbox
      {...(referenciaRolagem ? { ref: referenciaRolagem } : {})}
      stickyScroll
      stickyStart="bottom"
      width={layout.larguraConversa}
      height={layout.alturaConversa}
      flexGrow={1}
      paddingLeft={1}
      paddingRight={1}
      paddingTop={1}
      backgroundColor={paleta.fundoPrincipal}
    >
      {vazio ? <BlocoDeBoasVindas tema={tema} /> : null}
      <ResumoDeEdicoes alteracoes={alteracoesDeArquivos} tema={tema} />
      {itens.map((item) => (
        <CartaoDeItem
          key={item.id}
          item={item}
          modoDeDiff={modoDeDiff}
          largura={layout.larguraConversa}
          tema={tema}
          {...(aoCopiarCodigo ? { aoCopiarCodigo } : {})}
        />
      ))}
      {ocupado || textoEmStreaming.length > 0 ? (
        <box
          flexDirection="column"
          paddingLeft={1}
          paddingRight={1}
          backgroundColor={paleta.fundoSuperficie}
        >
          <text fg={paleta.melBrilho}>
            <strong>{icones.carregando} Hivecode</strong>
          </text>
          {textoEmStreaming.length > 0 ? (
            <ConteudoMarkdown conteudo={textoEmStreaming} tema={tema} />
          ) : (
            <text fg={paleta.assistente}>Pensando...</text>
          )}
        </box>
      ) : null}
    </scrollbox>
  )
}
