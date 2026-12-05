import type { SegmentoInlineMarkdown } from '@tui/markdown/analisarInlineMarkdown'
import { type CelulaFormatada, formatarTabelaMarkdown } from '@tui/markdown/formatarTabelaMarkdown'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'
import { Fragment } from 'react'

export type PropriedadesDaTabelaMarkdown = {
  readonly cabecalhos: readonly string[]
  readonly linhas: readonly (readonly string[])[]
  readonly tema: TemaDoHivecode
}

function renderizarSegmentoDeCelula(
  seg: SegmentoInlineMarkdown,
  chave: string,
  tema: TemaDoHivecode,
) {
  switch (seg.tipo) {
    case 'negrito':
      return <strong key={chave}>{seg.texto}</strong>
    case 'italico':
      return <em key={chave}>{seg.texto}</em>
    case 'codigo':
      return (
        <span key={chave} fg={tema.paleta.melBrilho}>
          {seg.texto}
        </span>
      )
    case 'link':
      return (
        <span key={chave} fg={tema.paleta.mel}>
          <u>{seg.texto}</u> <span fg={tema.paleta.textoSuave}>({seg.destino})</span>
        </span>
      )
    case 'texto':
      return <span key={chave}>{seg.texto}</span>
  }
}

function LinhaDeCelulas({
  idLinha,
  celulas,
  vertical,
  corTexto,
  tema,
}: {
  readonly idLinha: string
  readonly celulas: readonly CelulaFormatada[]
  readonly vertical: string
  readonly corTexto: string
  readonly tema: TemaDoHivecode
}) {
  return (
    <text fg={corTexto}>
      <span fg={tema.paleta.borda}>{vertical}</span>
      {celulas.map((celula, colIdx) => {
        const chaveCol = `${idLinha}-c${colIdx}`
        return (
          <Fragment key={chaveCol}>
            {' '}
            {celula.segmentos.map((seg, segIdx) =>
              renderizarSegmentoDeCelula(seg, `${chaveCol}-s${segIdx}`, tema),
            )}
            {celula.preenchimento} <span fg={tema.paleta.borda}>{vertical}</span>
          </Fragment>
        )
      })}
    </text>
  )
}

export function TabelaMarkdown({ cabecalhos, linhas, tema }: PropriedadesDaTabelaMarkdown) {
  const formatada = formatarTabelaMarkdown(cabecalhos, linhas, tema.estiloDeBorda, {
    suportaUnicode: tema.suportaUnicode,
  })
  const { paleta } = tema

  return (
    <box flexDirection="column" marginTop={1} marginBottom={1}>
      <text fg={paleta.borda}>{formatada.bordaSuperior}</text>
      <LinhaDeCelulas
        idLinha="cabecalho"
        celulas={formatada.celulasCabecalho}
        vertical={formatada.vertical}
        corTexto={paleta.melBrilho}
        tema={tema}
      />
      <text fg={paleta.borda}>{formatada.bordaDivisoria}</text>
      {formatada.linhas.map((linha) => (
        <LinhaDeCelulas
          key={linha.id}
          idLinha={linha.id}
          celulas={linha.celulas}
          vertical={formatada.vertical}
          corTexto={paleta.textoPrincipal}
          tema={tema}
        />
      ))}
      <text fg={paleta.borda}>{formatada.bordaInferior}</text>
    </box>
  )
}
