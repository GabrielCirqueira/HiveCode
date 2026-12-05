import type { ResumoDeSessao } from '@hivecode/core'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDoSeletorDeSessoes = {
  readonly consulta: string
  readonly somenteDiretorioAtual: boolean
  readonly sessoes: readonly ResumoDeSessao[]
  readonly indiceSelecionado: number
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
}

const MAXIMO_VISIVEL = 8

export function SeletorDeSessoes({
  consulta,
  somenteDiretorioAtual,
  sessoes,
  indiceSelecionado,
  tema,
  layout,
}: PropriedadesDoSeletorDeSessoes) {
  const { paleta, icones } = tema
  const visiveis = sessoes.slice(0, MAXIMO_VISIVEL)
  const selecionada = visiveis[indiceSelecionado] ?? visiveis[0]
  const larguraModal = Math.max(40, Math.min(82, layout.largura - 4))
  const esquerda = Math.max(0, Math.floor((layout.largura - larguraModal) / 2))

  return (
    <box
      position="absolute"
      top={2}
      left={esquerda}
      width={larguraModal}
      flexDirection="column"
      border
      borderStyle={tema.estiloDeBorda}
      borderColor={paleta.mel}
      backgroundColor={paleta.fundoElevado}
      padding={1}
    >
      <text fg={paleta.melBrilho}>
        <strong>
          {icones.marca} Sessões ({somenteDiretorioAtual ? 'este diretório' : 'todos'})
        </strong>
      </text>
      <text fg={paleta.textoPrincipal}>
        Buscar: {consulta.length > 0 ? consulta : '(digite título, id ou trecho)'}
      </text>
      {visiveis.length === 0 ? (
        <text fg={paleta.textoSuave}>Nenhuma sessão encontrada.</text>
      ) : (
        visiveis.map((item, indice) => {
          const ativo = indice === indiceSelecionado
          const data = item.atualizadaEmUtc.slice(0, 16).replace('T', ' ')
          return (
            <text
              key={item.id}
              fg={ativo ? paleta.melBrilho : paleta.textoPrincipal}
              bg={ativo ? paleta.fundoSuperficie : paleta.fundoElevado}
            >
              {ativo ? '> ' : '  '}
              {item.id.slice(0, 10)} {icones.separador} {item.titulo.slice(0, 34)} (
              {item.quantidadeDeMensagens} msgs {icones.separador} {data})
            </text>
          )
        })
      )}
      {selecionada?.previa ? (
        <text fg={paleta.textoSecundario}>
          Prévia: {selecionada.previa.slice(0, larguraModal - 12)}
        </text>
      ) : null}
      <text fg={paleta.textoSuave}>
        ↑/↓ navegar {icones.separador} Enter retomar {icones.separador} Tab alternar diretório{' '}
        {icones.separador} Esc fechar
      </text>
    </box>
  )
}
