export type ModoDeFerramentas = 'resumido' | 'completo'
export type ModoDeAnimacoes = 'completas' | 'reduzidas' | 'nenhuma'

export type ConfiguracaoDeUsuario = {
  readonly modoDeFerramentas: ModoDeFerramentas
  readonly animacoes: ModoDeAnimacoes
  readonly tema?: string
  readonly copiarAoSelecionar: boolean
  readonly mouse: boolean
  readonly perguntarRetomarSessao: boolean
  readonly limiteDePassos?: number
}

export const CONFIGURACAO_DE_USUARIO_PADRAO: ConfiguracaoDeUsuario = {
  modoDeFerramentas: 'resumido',
  animacoes: 'completas',
  copiarAoSelecionar: true,
  mouse: true,
  perguntarRetomarSessao: true,
}
