import type { ItemDeConversa, TipoDeItemDeConversa } from '@tui/estado/EstadoDaInterface'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDaAreaDeConversa = {
  readonly itens: readonly ItemDeConversa[]
  readonly textoEmStreaming: string
  readonly ocupado: boolean
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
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
  tema,
}: {
  readonly item: ItemDeConversa
  readonly tema: TemaDoHivecode
}) {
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
      <text fg={estilo.corTexto}>{item.texto}</text>
    </box>
  )
}

export function AreaDeConversa({
  itens,
  textoEmStreaming,
  ocupado,
  tema,
  layout,
}: PropriedadesDaAreaDeConversa) {
  const { paleta, icones } = tema
  const vazio = itens.length === 0 && !ocupado && textoEmStreaming.length === 0

  return (
    <scrollbox
      stickyScroll
      stickyStart="bottom"
      height={layout.alturaConversa}
      flexGrow={1}
      paddingLeft={1}
      paddingRight={1}
      paddingTop={1}
      backgroundColor={paleta.fundoPrincipal}
    >
      {vazio ? <BlocoDeBoasVindas tema={tema} /> : null}
      {itens.map((item) => (
        <CartaoDeItem key={item.id} item={item} tema={tema} />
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
          <text fg={paleta.assistente}>
            {textoEmStreaming.length > 0 ? textoEmStreaming : 'Pensando...'}
          </text>
        </box>
      ) : null}
    </scrollbox>
  )
}
