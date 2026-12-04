import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { ItemDaPaleta } from '@tui/paleta/itensDaPaleta'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDaPaletaDeComandos = {
  readonly consulta: string
  readonly itens: readonly ItemDaPaleta[]
  readonly indiceSelecionado: number
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
}

const LARGURA_MAXIMA = 72
const MARGEM = 4

type ItemVisivel = {
  readonly item: ItemDaPaleta
  readonly selecionado: boolean
}

function montarItensVisiveis(
  itens: readonly ItemDaPaleta[],
  indiceSelecionado: number,
  linhasPossiveis: number,
): readonly ItemVisivel[] {
  const inicio = Math.max(
    0,
    Math.min(indiceSelecionado - linhasPossiveis + 1, itens.length - linhasPossiveis),
  )
  return itens.slice(inicio, inicio + linhasPossiveis).map((item, deslocamento) => ({
    item,
    selecionado: inicio + deslocamento === indiceSelecionado,
  }))
}

function LinhaDaPaleta({
  visivel,
  tema,
}: {
  readonly visivel: ItemVisivel
  readonly tema: TemaDoHivecode
}) {
  const { paleta, icones } = tema
  const { item, selecionado } = visivel
  const atalho = item.atalho.length > 0 ? `  [${item.atalho}]` : ''
  return (
    <text
      fg={selecionado ? paleta.melBrilho : paleta.textoSecundario}
      bg={selecionado ? paleta.melSuave : paleta.fundoSuperficie}
    >
      {selecionado ? `${icones.prompt} ` : '  '}
      <strong>{item.rotulo}</strong> {icones.separador} {item.descricao}
      {atalho}
    </text>
  )
}

export function PaletaDeComandos({
  consulta,
  itens,
  indiceSelecionado,
  tema,
  layout,
}: PropriedadesDaPaletaDeComandos) {
  const { paleta, icones } = tema
  const largura = Math.min(LARGURA_MAXIMA, layout.largura - MARGEM)
  const linhasPossiveis = Math.max(1, layout.altura - MARGEM - 4)
  const visiveis = montarItensVisiveis(itens, indiceSelecionado, linhasPossiveis)

  return (
    <box
      position="absolute"
      zIndex={10}
      top={2}
      left={Math.floor((layout.largura - largura) / 2)}
      width={largura}
      flexDirection="column"
      border
      borderStyle={tema.estiloDeBorda}
      borderColor={paleta.bordaFoco}
      backgroundColor={paleta.fundoSuperficie}
      paddingLeft={1}
      paddingRight={1}
    >
      <text fg={paleta.melBrilho}>
        <strong>
          {icones.marca} Paleta {icones.separador} Enter executa {icones.separador} Esc fecha
        </strong>
      </text>
      <text fg={paleta.textoPrincipal}>
        <span fg={paleta.melBrilho}>{icones.prompt} </span>
        {consulta}
        <span fg={paleta.fundoSuperficie} bg={paleta.melBrilho}>
          {' '}
        </span>
      </text>
      {visiveis.length === 0 ? (
        <text fg={paleta.textoSuave}>Nenhum comando encontrado.</text>
      ) : (
        visiveis.map((visivel) => (
          <LinhaDaPaleta key={visivel.item.id} visivel={visivel} tema={tema} />
        ))
      )}
    </box>
  )
}
