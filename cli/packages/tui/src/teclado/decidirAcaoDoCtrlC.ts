export const JANELA_DE_CONFIRMACAO_DE_SAIDA_MS = 2_000

export const AVISO_CONFIRMAR_SAIDA = 'Pressione Ctrl+C de novo para sair'

export type EstadoParaCtrlC = {
  readonly temSelecao: boolean
  readonly ocupado: boolean
  readonly entradaVazia: boolean
  readonly saidaArmadaAte?: number
  readonly agoraEmMs: number
}

export type DecisaoDoCtrlC =
  | { readonly tipo: 'copiar_selecao' }
  | { readonly tipo: 'interromper' }
  | { readonly tipo: 'limpar_entrada' }
  | { readonly tipo: 'armar_saida'; readonly armadaAte: number; readonly aviso: string }
  | { readonly tipo: 'sair' }

export function decidirAcaoDoCtrlC(estado: EstadoParaCtrlC): DecisaoDoCtrlC {
  if (estado.temSelecao) {
    return { tipo: 'copiar_selecao' }
  }
  if (estado.ocupado) {
    return { tipo: 'interromper' }
  }
  if (!estado.entradaVazia) {
    return { tipo: 'limpar_entrada' }
  }
  if (estado.saidaArmadaAte !== undefined && estado.agoraEmMs <= estado.saidaArmadaAte) {
    return { tipo: 'sair' }
  }
  return {
    tipo: 'armar_saida',
    armadaAte: estado.agoraEmMs + JANELA_DE_CONFIRMACAO_DE_SAIDA_MS,
    aviso: AVISO_CONFIRMAR_SAIDA,
  }
}
