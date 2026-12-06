export const VERSAO_DO_FORMATO_DE_SESSAO = 1 as const

export const TIPOS_DE_REGISTRO_DE_SESSAO = [
  'sessao_iniciada',
  'mensagem_do_usuario',
  'resposta_do_assistente',
  'ferramenta_iniciada',
  'ferramenta_concluida',
  'arquivo_lido',
  'arquivo_alterado',
  'comando_executado',
  'aprovacao',
  'provedor_trocado',
  'erro_ocorrido',
  'verificacao',
  'compactacao',
  'comando_slash',
  'resposta_reiniciada',
  'uso_de_tokens',
  'relatorio_enviado',
] as const

export type TipoDeRegistroDeSessao = (typeof TIPOS_DE_REGISTRO_DE_SESSAO)[number]

export const EVENTOS_SEM_REGISTRO_DE_SESSAO = ['TextoRecebido', 'ProvedorEmUso'] as const

export type AmbienteDaSessao = {
  readonly versaoDoCli: string
  readonly commitDoCli?: string
  readonly sistema: string
  readonly bun: string
  readonly shell: string
  readonly projeto: { readonly nome: string }
  readonly git?: { readonly branch: string; readonly commit: string }
}

type ArgumentosDeFerramentaRegistrados = {
  readonly alvo?: string
  readonly tokensDaChamada?: number
}

export type DadosPorTipoDeRegistro = {
  readonly sessao_iniciada: { readonly ambiente: AmbienteDaSessao }
  readonly mensagem_do_usuario: { readonly texto: string }
  readonly resposta_do_assistente: { readonly texto: string }
  readonly ferramenta_iniciada: {
    readonly nome: string
    readonly argumentos: ArgumentosDeFerramentaRegistrados
  }
  readonly ferramenta_concluida: {
    readonly nome: string
    readonly sucesso: boolean
    readonly resultado: string
    readonly duracaoMs?: number
  }
  readonly arquivo_lido: {
    readonly caminho: string
    readonly tamanho: number
    readonly conteudo: string
  }
  readonly arquivo_alterado: { readonly caminho: string; readonly diff: string }
  readonly comando_executado: {
    readonly comando: string
    readonly saida: string
    readonly codigoDeSaida: number
    readonly duracaoMs: number
  }
  readonly aprovacao: { readonly pedido: string; readonly decisao: string }
  readonly provedor_trocado: {
    readonly de: string
    readonly para: string
    readonly motivo: string
    readonly voltaEmSegundos?: number
  }
  readonly erro_ocorrido: { readonly mensagem: string }
  readonly verificacao: { readonly resultado: string }
  readonly compactacao: { readonly resumo: string }
  readonly comando_slash: { readonly comando: string }
  readonly resposta_reiniciada: Readonly<Record<string, never>>
  readonly uso_de_tokens: {
    readonly provedorId: string
    readonly modelo: string
    readonly entrada: number
    readonly saida: number
  }
  readonly relatorio_enviado: { readonly id: string }
}

export type ContextoDoRegistro = {
  readonly sequencia: number
  readonly instante: string
}

export type RegistroDeSessao = {
  [Tipo in TipoDeRegistroDeSessao]: {
    readonly versaoDoFormato: typeof VERSAO_DO_FORMATO_DE_SESSAO
    readonly sequencia: number
    readonly instante: string
    readonly tipo: Tipo
    readonly dados: DadosPorTipoDeRegistro[Tipo]
    readonly truncado?: boolean
    readonly bytesOriginais?: number
  }
}[TipoDeRegistroDeSessao]

export function criarRegistroDeSessao(
  contexto: ContextoDoRegistro,
  tipo: TipoDeRegistroDeSessao,
  dados: DadosPorTipoDeRegistro[TipoDeRegistroDeSessao],
): RegistroDeSessao {
  const registro = {
    versaoDoFormato: VERSAO_DO_FORMATO_DE_SESSAO,
    sequencia: contexto.sequencia,
    instante: contexto.instante,
    tipo,
    dados,
  }
  return registro as unknown as RegistroDeSessao
}
