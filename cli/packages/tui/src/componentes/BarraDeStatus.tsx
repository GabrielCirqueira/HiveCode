import type { ModoDeDiff } from '@tui/diff/gerarDiffDeArquivo'
import type { AvisoDeStatus } from '@tui/estado/TiposDaInterface'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDaBarraDeStatus = {
  readonly provedorAtivo: string
  readonly modeloAtivo: string
  readonly ocupado: boolean
  readonly ferramentaAtual?: string
  readonly avisoDeStatus?: AvisoDeStatus
  readonly agoraEmMs?: number
  readonly modoDeDiff: ModoDeDiff
  readonly painelAberto?: boolean
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
}

function truncarTexto(texto: string, limite: number): string {
  if (limite <= 3 || texto.length <= limite) {
    return texto.slice(0, Math.max(0, limite))
  }
  return `${texto.slice(0, limite - 1)}…`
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
  avisoDeStatus,
  agoraEmMs,
  modoDeDiff,
  painelAberto = false,
  tema,
  layout,
}: PropriedadesDaBarraDeStatus) {
  const { paleta, icones } = tema
  const sep = ` ${icones.separador} `
  const avisoAtivo =
    avisoDeStatus && (agoraEmMs ?? Date.now()) <= avisoDeStatus.expiraEmMs
      ? avisoDeStatus.texto
      : undefined
  const statusTexto = avisoAtivo ?? formatarEstadoAtual(ocupado, ferramentaAtual, tema)
  const rotuloDiff = modoDeDiff === 'lado_a_lado' ? 'diff:lado' : 'diff:unif'
  const rotuloPainel = painelAberto ? 'painel:on' : 'painel:off'
  const textoEsquerdoCompleto = layout.modoCompacto
    ? `${icones.provedor} ${provedorAtivo}${sep}${statusTexto}`
    : `${icones.provedor} ${provedorAtivo}${sep}${modeloAtivo}${sep}${statusTexto}`
  const limiteEsquerdo = Math.max(20, Math.floor(layout.largura * 0.6))
  const textoEsquerdo = truncarTexto(textoEsquerdoCompleto, limiteEsquerdo)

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
      <text fg={paleta.mel}>{textoEsquerdo}</text>
      <text fg={paleta.textoSecundario}>
        {icones.tema} {tema.nome}
        {layout.modoCompacto ? '' : `${sep}${rotuloDiff}${sep}${rotuloPainel}`}
        {layout.mostrarAtalhos ? `${sep}Ctrl+T tema${sep}Ctrl+B painel` : ''}
      </text>
    </box>
  )
}
