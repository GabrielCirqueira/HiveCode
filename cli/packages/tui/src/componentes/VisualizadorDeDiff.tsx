import type { SegmentoDeDiff } from '@tui/diff/calcularTrechosDeDiff'
import { criarEstiloVisualDeDiff } from '@tui/diff/criarEstiloDeSintaxeDoTema'
import type { AlteracaoVisualDeArquivo, ModoDeDiff } from '@tui/diff/gerarDiffDeArquivo'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'
import { useMemo, useState } from 'react'

export type PropriedadesDoVisualizadorDeDiff = {
  readonly alteracao: AlteracaoVisualDeArquivo
  readonly modo: ModoDeDiff
  readonly larguraDisponivel: number
  readonly tema: TemaDoHivecode
  readonly expandidoExterno?: boolean
}

const LARGURA_MINIMA_LADO_A_LADO = 120

function descreverAcaoDoArquivo(alteracao: AlteracaoVisualDeArquivo): string {
  if (alteracao.criado) {
    return 'criado'
  }
  return alteracao.removido ? 'removido' : 'editado'
}

function calcularLarguraDasColunas(segmentos: readonly SegmentoDeDiff[]): number {
  let maior = 1
  for (const seg of segmentos) {
    if (seg.tipo !== 'trecho') continue
    for (const linha of seg.trecho.linhas) {
      maior = Math.max(maior, linha.linhaAntiga ?? 0, linha.linhaNova ?? 0)
    }
  }
  return Math.max(2, String(maior).length)
}

function limitarLinhaLonga(texto: string, larguraMaxima: number): string {
  if (larguraMaxima <= 3 || texto.length <= larguraMaxima) {
    return texto
  }
  return `${texto.slice(0, larguraMaxima - 1)}…`
}

type LinhaNumerada = Extract<
  SegmentoDeDiff,
  { readonly tipo: 'trecho' }
>['trecho']['linhas'][number]

function LinhaDeDiffDuasColunas({
  linha,
  larg,
  larguraTexto,
  tema,
}: {
  readonly linha: LinhaNumerada
  readonly larg: number
  readonly larguraTexto: number
  readonly tema: TemaDoHivecode
}) {
  const { paleta } = tema
  const vazio = ' '.repeat(larg)
  const colAntiga =
    linha.linhaAntiga !== undefined ? String(linha.linhaAntiga).padStart(larg) : vazio
  const colNova = linha.linhaNova !== undefined ? String(linha.linhaNova).padStart(larg) : vazio
  const sinal = linha.tipo === 'adicionada' ? '+' : linha.tipo === 'removida' ? '-' : ' '
  const corTexto =
    linha.tipo === 'adicionada'
      ? paleta.sucesso
      : linha.tipo === 'removida'
        ? paleta.erro
        : paleta.textoSecundario
  return (
    <text fg={corTexto}>
      <span fg={paleta.textoSuave}>{`${colAntiga} ${colNova} │ `}</span>
      {`${sinal} ${limitarLinhaLonga(linha.texto, larguraTexto)}`}
    </text>
  )
}

function DiffDuasColunas({
  segmentos,
  larguraDisponivel,
  tema,
}: {
  readonly segmentos: readonly SegmentoDeDiff[]
  readonly larguraDisponivel: number
  readonly tema: TemaDoHivecode
}) {
  const { paleta } = tema
  const larg = calcularLarguraDasColunas(segmentos)
  const larguraTexto = Math.max(16, larguraDisponivel - (larg * 2 + 8))

  return (
    <box flexDirection="column">
      {segmentos.map((seg) => {
        if (seg.tipo === 'oculto') {
          return (
            <text key={seg.id} fg={paleta.textoSuave} selectable={false}>
              {`⋯ ${seg.quantidade} linhas sem alteração`}
            </text>
          )
        }
        const linhasComChave = seg.trecho.linhas.map((linha, idx) => ({
          chave: `${seg.trecho.id}-${linha.tipo}-${linha.linhaAntiga ?? 'x'}-${linha.linhaNova ?? 'x'}-${idx}`,
          linha,
        }))
        return (
          <box key={seg.trecho.id} flexDirection="column">
            {linhasComChave.map((entrada) => (
              <LinhaDeDiffDuasColunas
                key={entrada.chave}
                linha={entrada.linha}
                larg={larg}
                larguraTexto={larguraTexto}
                tema={tema}
              />
            ))}
          </box>
        )
      })}
    </box>
  )
}

function CorpoDoDiff({
  alteracao,
  modoEfetivo,
  expandido,
  larguraDisponivel,
  tema,
}: {
  readonly alteracao: AlteracaoVisualDeArquivo
  readonly modoEfetivo: 'unified' | 'split'
  readonly expandido: boolean
  readonly larguraDisponivel: number
  readonly tema: TemaDoHivecode
}) {
  const estilo = useMemo(() => criarEstiloVisualDeDiff(tema), [tema])
  if (modoEfetivo === 'unified' && !expandido && alteracao.segmentos.length > 0) {
    return (
      <DiffDuasColunas
        segmentos={alteracao.segmentos}
        larguraDisponivel={larguraDisponivel}
        tema={tema}
      />
    )
  }
  return (
    <diff
      diff={expandido ? alteracao.patchCompleto : alteracao.patchUnificado}
      view={modoEfetivo}
      showLineNumbers
      syntaxStyle={estilo.syntaxStyle}
      {...(alteracao.filetype !== undefined ? { filetype: alteracao.filetype } : {})}
      addedBg={estilo.addedBg}
      removedBg={estilo.removedBg}
      contextBg={estilo.contextBg}
      addedSignColor={estilo.addedSignColor}
      removedSignColor={estilo.removedSignColor}
      lineNumberFg={estilo.lineNumberFg}
      lineNumberBg={estilo.lineNumberBg}
    />
  )
}

export function VisualizadorDeDiff({
  alteracao,
  modo,
  larguraDisponivel,
  tema,
  expandidoExterno = false,
}: PropriedadesDoVisualizadorDeDiff) {
  const [expandidoLocal, definirExpandidoLocal] = useState(false)
  const expandido = expandidoExterno || expandidoLocal
  const modoEfetivo: 'unified' | 'split' =
    modo === 'lado_a_lado' && larguraDisponivel >= LARGURA_MINIMA_LADO_A_LADO ? 'split' : 'unified'
  const rotuloModo = modoEfetivo === 'split' ? 'lado a lado' : 'unificado'
  const { paleta, icones } = tema

  return (
    <box
      flexDirection="column"
      border
      borderStyle={tema.estiloDeBorda}
      borderColor={paleta.borda}
      backgroundColor={paleta.fundoSuperficie}
      paddingLeft={1}
      paddingRight={1}
      marginBottom={1}
    >
      <box flexDirection="row" justifyContent="space-between">
        <text fg={paleta.melBrilho} selectable={false}>
          <strong>
            {icones.ferramenta} {alteracao.caminho} ({descreverAcaoDoArquivo(alteracao)})
          </strong>
        </text>
        <text fg={paleta.textoSecundario} selectable={false}>
          <span fg={paleta.sucesso}>+{alteracao.linhasAdicionadas}</span>{' '}
          <span fg={paleta.erro}>-{alteracao.linhasRemovidas}</span> {icones.separador} {rotuloModo}
        </text>
      </box>
      <CorpoDoDiff
        alteracao={alteracao}
        modoEfetivo={modoEfetivo}
        expandido={expandido}
        larguraDisponivel={larguraDisponivel}
        tema={tema}
      />
      {alteracao.linhasOcultasTotais > 0 ? (
        <box {...{ onMouseDown: () => definirExpandidoLocal((v) => !v) }}>
          <text fg={paleta.textoSecundario} selectable={false}>
            {expandido
              ? '[recolher linhas inalteradas]'
              : `⋯ ${alteracao.linhasOcultasTotais} linhas sem alteração [expandir]`}
          </text>
        </box>
      ) : null}
    </box>
  )
}
