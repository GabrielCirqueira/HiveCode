import type { RegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'

const CAMPOS_DE_CONTEUDO = ['conteudo', 'saida', 'diff', 'resultado'] as const

export function enxugarRegistro(registro: RegistroDeSessao): RegistroDeSessao {
  const dados: Record<string, unknown> = { ...registro.dados }
  for (const campo of CAMPOS_DE_CONTEUDO) {
    if (typeof dados[campo] === 'string') {
      dados[campo] = ''
    }
  }
  return { ...registro, dados } as RegistroDeSessao
}
