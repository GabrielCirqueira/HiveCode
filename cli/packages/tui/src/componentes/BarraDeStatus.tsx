import type { ModoDeDiff } from '@tui/diff/gerarDiffDeArquivo'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDaBarraDeStatus = {
  readonly provedorAtivo: string
  readonly modeloAtivo: string
  readonly ocupado: boolean
  readonly ferramentaAtual?: string
  readonly modoDeDiff: ModoDeDiff
  readonly painelAberto?: boolean
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
}

function formatarEstadoAtual(
  ocupado: boolean,
  ferramentaAtual: string | undefined,
  tema: TemaDoHivecode,
): string {
  if (ferramentaAtual) {
    return `${tema.icones.ferramenta} ${ferramentaAtual}`
  }
  return ocupado ? `${tema.icones.carregando} respondendo` : `${tema.icones.sucesso} pronto`
}

export function BarraDeStatus({
  provedorAtivo,
  modeloAtivo,
  ocupado,
  ferramentaAtual,
  modoDeDiff,
  painelAberto = false,
  tema,
  layout,
}: PropriedadesDaBarraDeStatus) {
  const { paleta, icones } = tema
  const sep = ` ${icones.separador} `
  const statusTexto = formatarEstadoAtual(ocupado, ferramentaAtual, tema)
  const rotuloDiff = modoDeDiff === 'lado_a_lado' ? 'diff:lado' : 'diff:unif'
  const rotuloPainel = painelAberto ? 'painel:on' : 'painel:off'

  return (
    <box
      flexDirection="row"
      justifyContent="space-between"
      alignItems="center"
      height={layout.alturaStatus}
      paddingLeft={1}
      paddingRight={1}
      backgroundColor={paleta.fundoSuperficie}
    >
      <text fg={paleta.mel}>
        {icones.provedor} {provedorAtivo}
        {layout.modoCompacto ? '' : `${sep}${modeloAtivo}`}
        {`${sep}${statusTexto}`}
      </text>
      <text fg={paleta.textoSecundario}>
        {icones.tema} {tema.nome}
        {layout.modoCompacto ? '' : `${sep}${rotuloDiff}${sep}${rotuloPainel}`}
        {layout.mostrarAtalhos ? `${sep}Ctrl+T tema${sep}Ctrl+B painel` : ''}
      </text>
    </box>
  )
}
