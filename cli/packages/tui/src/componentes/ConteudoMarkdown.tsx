import { BlocoDeCodigo } from '@tui/componentes/BlocoDeCodigo'
import { TabelaMarkdown } from '@tui/componentes/TabelaMarkdown'
import {
  analisarInlineMarkdown,
  type SegmentoInlineMarkdown,
} from '@tui/markdown/analisarInlineMarkdown'
import { analisarMarkdown, type BlocoDeMarkdown } from '@tui/markdown/analisarMarkdown'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDoConteudoMarkdown = {
  readonly conteudo: string
  readonly tema: TemaDoHivecode
  readonly aoCopiarCodigo?: (texto: string) => void
}

function renderizarSegmento(segmento: SegmentoInlineMarkdown, chave: string, tema: TemaDoHivecode) {
  switch (segmento.tipo) {
    case 'negrito':
      return <strong key={chave}>{segmento.texto}</strong>
    case 'italico':
      return <em key={chave}>{segmento.texto}</em>
    case 'codigo':
      return (
        <span key={chave} fg={tema.paleta.melBrilho} bg={tema.paleta.fundoElevado}>
          {` ${segmento.texto} `}
        </span>
      )
    case 'link':
      return (
        <span key={chave} fg={tema.paleta.mel}>
          <u>{segmento.texto}</u> ({segmento.destino})
        </span>
      )
    case 'texto':
      return <span key={chave}>{segmento.texto}</span>
  }
}

function TextoInline({ texto, tema }: { readonly texto: string; readonly tema: TemaDoHivecode }) {
  const segmentos = analisarInlineMarkdown(texto)
  const identificados = segmentos.map((segmento, indice) => ({
    id: `seg-${indice}-${segmento.tipo}`,
    segmento,
  }))
  return (
    <text fg={tema.paleta.assistente}>
      {identificados.map((entrada) => renderizarSegmento(entrada.segmento, entrada.id, tema))}
    </text>
  )
}

function ListaMarkdown({
  ordenada,
  itens,
  tema,
}: {
  readonly ordenada: boolean
  readonly itens: readonly string[]
  readonly tema: TemaDoHivecode
}) {
  const { paleta, icones } = tema
  const linhas = itens.map((texto, indice) => ({
    id: `lista-${indice + 1}-${texto.slice(0, 12)}`,
    marcador: ordenada ? `${indice + 1}. ` : `${icones.separador} `,
    texto,
  }))
  return (
    <box flexDirection="column" paddingLeft={1}>
      {linhas.map((item) => (
        <box key={item.id} flexDirection="row">
          <text fg={paleta.mel}>{item.marcador}</text>
          <TextoInline texto={item.texto} tema={tema} />
        </box>
      ))}
    </box>
  )
}

function CitacaoMarkdown({
  linhas,
  tema,
}: {
  readonly linhas: readonly string[]
  readonly tema: TemaDoHivecode
}) {
  const identificadas = linhas.map((texto, indice) => ({
    id: `citacao-${indice + 1}-${texto.slice(0, 12)}`,
    texto,
  }))
  return (
    <box flexDirection="column" paddingLeft={1}>
      {identificadas.map((linha) => (
        <text key={linha.id} fg={tema.paleta.textoSecundario}>
          <span fg={tema.paleta.mel}>| </span>
          {linha.texto}
        </text>
      ))}
    </box>
  )
}

function BlocoRenderizado({
  bloco,
  tema,
  aoCopiarCodigo,
}: {
  readonly bloco: BlocoDeMarkdown
  readonly tema: TemaDoHivecode
  readonly aoCopiarCodigo?: (texto: string) => void
}) {
  const { paleta, icones } = tema
  switch (bloco.tipo) {
    case 'titulo':
      return (
        <text fg={bloco.nivel === 1 ? paleta.melBrilho : paleta.mel}>
          <strong>
            {bloco.nivel === 1 ? `${icones.marca} ` : ''}
            {bloco.texto}
          </strong>
        </text>
      )
    case 'paragrafo':
      return <TextoInline texto={bloco.texto} tema={tema} />
    case 'codigo':
      return (
        <BlocoDeCodigo
          linguagem={bloco.linguagem}
          conteudo={bloco.conteudo}
          tema={tema}
          {...(aoCopiarCodigo ? { aoCopiar: aoCopiarCodigo } : {})}
        />
      )
    case 'lista':
      return <ListaMarkdown ordenada={bloco.ordenada} itens={bloco.itens} tema={tema} />
    case 'citacao':
      return <CitacaoMarkdown linhas={bloco.linhas} tema={tema} />
    case 'tabela':
      return <TabelaMarkdown cabecalhos={bloco.cabecalhos} linhas={bloco.linhas} tema={tema} />
    case 'separador':
      return <text fg={paleta.borda}>{'─'.repeat(24)}</text>
  }
}

export function ConteudoMarkdown({
  conteudo,
  tema,
  aoCopiarCodigo,
}: PropriedadesDoConteudoMarkdown) {
  const blocos = analisarMarkdown(conteudo)
  if (blocos.length === 0) {
    return <text fg={tema.paleta.assistente}>{conteudo}</text>
  }
  const identificados = blocos.map((bloco, indice) => ({
    id: `bloco-${indice + 1}-${bloco.tipo}`,
    bloco,
  }))
  return (
    <box flexDirection="column">
      {identificados.map((entrada) => (
        <BlocoRenderizado
          key={entrada.id}
          bloco={entrada.bloco}
          tema={tema}
          {...(aoCopiarCodigo ? { aoCopiarCodigo } : {})}
        />
      ))}
    </box>
  )
}
