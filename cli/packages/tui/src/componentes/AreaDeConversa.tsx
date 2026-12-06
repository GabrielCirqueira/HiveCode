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

function formatarRotulo(simples: string, colchetes: string, tema: TemaDoHivecode): string {
  return tema.estiloDeRotulo === 'colchetes' ? colchetes : simples
}

function obterEstiloDoItem(tipo: TipoDeItemDeConversa, tema: TemaDoHivecode): EstiloDeItem {
  const { paleta, icones } = tema
  const semBloco = tema.estiloDeRotulo === 'colchetes'
  switch (tipo) {
    case 'usuario':
      return {
        rotulo: formatarRotulo(`${icones.usuario} Você`, '[VOCÊ]', tema),
        corRotulo: paleta.usuario,
        corTexto: paleta.textoPrincipal,
        fundo: semBloco ? paleta.fundoPrincipal : paleta.fundoElevado,
      }
    case 'assistente':
      return {
        rotulo: formatarRotulo(`${icones.assistente} Hivecode`, '[HIVE]', tema),
        corRotulo: paleta.melBrilho,
        corTexto: paleta.assistente,
        fundo: semBloco ? paleta.fundoPrincipal : paleta.fundoSuperficie,
      }
    case 'ferramenta':
    case 'grupo_ferramentas':
    case 'diff':
      return {
        rotulo: formatarRotulo(`${icones.ferramenta} Ferramenta`, '[TOOL]', tema),
        corRotulo: paleta.ferramenta,
        corTexto: paleta.textoSecundario,
        fundo: paleta.fundoPrincipal,
      }
    case 'erro':
      return {
        rotulo: formatarRotulo(`${icones.erro} Erro`, '[ERRO]', tema),
        corRotulo: paleta.erro,
        corTexto: paleta.erro,
        fundo: semBloco ? paleta.fundoPrincipal : paleta.fundoSuperficie,
      }
    case 'sistema':
      return {
        rotulo: formatarRotulo(`${icones.marca} Sistema`, '[SISTEMA]', tema),
        corRotulo: paleta.mel,
        corTexto: paleta.textoSecundario,
        fundo: paleta.fundoPrincipal,
      }
  }
}

function BlocoDeBoasVindas({ tema }: { readonly tema: TemaDoHivecode }) {
  const { paleta, icones, destaqueLateral } = tema
  return (
    <box flexDirection="column" padding={1} backgroundColor={paleta.fundoSuperficie}>
      <text fg={paleta.melBrilho}>
        <strong>
          {destaqueLateral} {icones.marca} Bem-vindo ao Hivecode
        </strong>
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
  if (item.compacto) {
    return (
      <box paddingLeft={1} paddingRight={1}>
        <text fg={tema.paleta.textoSuave} selectable={false}>
          {`${tema.icones.separador} ${item.texto}`}
        </text>
      </box>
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
      <text fg={estilo.corRotulo} selectable={false}>
        <strong>
          {tema.destaqueLateral} {estilo.rotulo}
        </strong>
      </text>
      <box flexDirection="column" paddingLeft={2}>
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
  const { paleta, icones, destaqueLateral } = tema
  const vazio = itens.length === 0 && !ocupado && textoEmStreaming.length === 0
  const rotuloStreaming =
    tema.estiloDeRotulo === 'colchetes' ? '[HIVE]' : `${icones.carregando} Hivecode`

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
        <box flexDirection="column" paddingLeft={1} paddingRight={1}>
          <text fg={paleta.melBrilho}>
            <strong>
              {destaqueLateral} {rotuloStreaming}
            </strong>
          </text>
          <box flexDirection="column" paddingLeft={2}>
            {textoEmStreaming.length > 0 ? (
              <ConteudoMarkdown conteudo={textoEmStreaming} tema={tema} />
            ) : (
              <text fg={paleta.assistente}>Pensando...</text>
            )}
          </box>
        </box>
      ) : null}
    </scrollbox>
  )
}
