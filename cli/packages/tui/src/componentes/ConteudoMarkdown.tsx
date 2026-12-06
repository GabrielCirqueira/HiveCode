import { BlocoDeCodigo } from '@tui/componentes/BlocoDeCodigo'
import { TabelaMarkdown } from '@tui/componentes/TabelaMarkdown'
import {
  analisarInlineMarkdown,
  type SegmentoInlineMarkdown,
} from '@tui/markdown/analisarInlineMarkdown'
import {
  analisarMarkdown,
  type BlocoDeMarkdown,
  type ItemDeListaMarkdown,
  type NivelDeTitulo,
} from '@tui/markdown/analisarMarkdown'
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
          {segmento.texto}
        </span>
      )
    case 'link':
      return (
        <span key={chave} fg={tema.paleta.mel}>
          <u>{segmento.texto}</u> <span fg={tema.paleta.textoSuave}>({segmento.destino})</span>
        </span>
      )
    case 'texto':
      return <span key={chave}>{segmento.texto}</span>
  }
}

function TextoInline({ texto, tema }: { readonly texto: string; readonly tema: TemaDoHivecode }) {
  const segmentos = analisarInlineMarkdown(texto)
  return (
    <text fg={tema.paleta.assistente}>
      {segmentos.map((seg, i) => renderizarSegmento(seg, `seg-${i}-${seg.tipo}`, tema))}
    </text>
  )
}

function TituloMarkdown({
  nivel,
  texto,
  tema,
}: {
  readonly nivel: NivelDeTitulo
  readonly texto: string
  readonly tema: TemaDoHivecode
}) {
  const { paleta, icones } = tema
  const cor =
    nivel === 1
      ? paleta.melBrilho
      : nivel <= 3
        ? paleta.mel
        : nivel === 4
          ? paleta.textoPrincipal
          : paleta.textoSecundario
  const prefixo = nivel === 1 ? `${icones.marca} ` : ''
  const conteudo = `${prefixo}${texto}`
  return (
    <text fg={cor}>
      <strong>{nivel <= 2 ? <u>{conteudo}</u> : conteudo}</strong>
    </text>
  )
}

function marcadorDeItem(
  item: ItemDeListaMarkdown,
  indice: number,
  ordenada: boolean,
  tema: TemaDoHivecode,
): string {
  if (item.marcada !== undefined) {
    if (tema.suportaUnicode) {
      return item.marcada ? '☑ ' : '☐ '
    }
    return item.marcada ? '[x] ' : '[ ] '
  }
  return ordenada ? `${item.numero ?? indice + 1}. ` : `${tema.icones.separador} `
}

function ListaMarkdown({
  ordenada,
  itens,
  tema,
}: {
  readonly ordenada: boolean
  readonly itens: readonly ItemDeListaMarkdown[]
  readonly tema: TemaDoHivecode
}) {
  const { paleta } = tema
  const entradas = itens.map((item, indice) => ({
    id: `lista-${indice + 1}-${item.texto.slice(0, 12)}`,
    marcador: marcadorDeItem(item, indice, ordenada, tema),
    item,
  }))
  return (
    <box flexDirection="column" paddingLeft={1}>
      {entradas.map((entrada) => (
        <box key={entrada.id} flexDirection="row" paddingLeft={entrada.item.nivel * 2}>
          <text fg={paleta.mel}>{entrada.marcador}</text>
          <TextoInline texto={entrada.item.texto} tema={tema} />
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
    segmentos: analisarInlineMarkdown(texto),
  }))
  return (
    <box flexDirection="column" paddingLeft={1}>
      {identificadas.map((linha) => (
        <text key={linha.id} fg={tema.paleta.textoSecundario}>
          <span fg={tema.paleta.mel}>{`${tema.destaqueLateral} `}</span>
          {linha.segmentos.map((seg, i) =>
            renderizarSegmento(seg, `${linha.id}-seg-${i}-${seg.tipo}`, tema),
          )}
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
  switch (bloco.tipo) {
    case 'titulo':
      return <TituloMarkdown nivel={bloco.nivel} texto={bloco.texto} tema={tema} />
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
      return <text fg={tema.paleta.borda}>{tema.separador.repeat(24)}</text>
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
