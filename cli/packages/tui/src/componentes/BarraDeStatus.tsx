import type { ModoDeAnimacoes } from '@hivecode/core'
import { Spinner } from '@tui/animacao/ComponentesDeAnimacao'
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
  readonly modoDeAnimacoes?: ModoDeAnimacoes
  readonly agoraEmMs?: number
  readonly modoDeDiff: ModoDeDiff
  readonly painelAberto?: boolean
  readonly perfilWeb?: string
  readonly rotuloDaWeb?: string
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

function montarTextoEsquerdo(
  props: Pick<
    PropriedadesDaBarraDeStatus,
    | 'provedorAtivo'
    | 'modeloAtivo'
    | 'ocupado'
    | 'ferramentaAtual'
    | 'avisoDeStatus'
    | 'agoraEmMs'
    | 'tema'
    | 'layout'
  >,
): { readonly texto: string; readonly mostrarSpinner: boolean } {
  const { paleta: _p, icones } = props.tema
  const sep = ` ${icones.separador} `
  const avisoAtivo =
    props.avisoDeStatus && (props.agoraEmMs ?? Date.now()) <= props.avisoDeStatus.expiraEmMs
      ? props.avisoDeStatus.texto
      : undefined
  const statusTexto =
    avisoAtivo ?? formatarEstadoAtual(props.ocupado, props.ferramentaAtual, props.tema)
  const completo = props.layout.modoCompacto
    ? `${icones.provedor} ${props.provedorAtivo}${sep}${statusTexto}`
    : `${icones.provedor} ${props.provedorAtivo}${sep}${props.modeloAtivo}${sep}${statusTexto}`
  const limite = Math.max(20, Math.floor(props.layout.largura * 0.6))
  return {
    texto: truncarTexto(completo, limite),
    mostrarSpinner: props.ocupado && !avisoAtivo,
  }
}

export function BarraDeStatus(props: PropriedadesDaBarraDeStatus) {
  const { modoDeDiff, painelAberto = false, modoDeAnimacoes = 'completas', tema, layout } = props
  const { paleta, icones, caracteresDeBorda } = tema
  const sep = ` ${caracteresDeBorda.vertical} `
  const { texto: textoEsquerdo, mostrarSpinner } = montarTextoEsquerdo(props)
  const rotuloDiff = modoDeDiff === 'lado_a_lado' ? 'diff:lado' : 'diff:unif'
  const rotuloPainel = painelAberto ? 'painel:on' : 'painel:off'

  return (
    <box
      flexDirection="row"
      flexShrink={0}
      justifyContent="space-between"
      alignItems="center"
      height={layout.alturaStatus}
      paddingLeft={1}
      paddingRight={1}
      backgroundColor={paleta.fundoSuperficie}
    >
      <text fg={paleta.mel} selectable={false}>
        {mostrarSpinner ? <Spinner ativo modo={modoDeAnimacoes} tema={tema} /> : null}
        {mostrarSpinner ? ' ' : ''}
        {textoEsquerdo}
      </text>
      <text fg={paleta.textoSecundario} selectable={false}>
        {props.rotuloDaWeb ? `${props.rotuloDaWeb}${sep}` : ''}
        {props.perfilWeb ? `web:${props.perfilWeb}${sep}` : ''}
        {icones.tema} {tema.nome}
        {layout.modoCompacto ? '' : `${sep}${rotuloDiff}${sep}${rotuloPainel}`}
        {layout.mostrarAtalhos ? `${sep}Ctrl+T tema${sep}Ctrl+K comandos` : ''}
      </text>
    </box>
  )
}
