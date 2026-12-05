import type { z } from 'zod'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import type { ConsultaDePermissao } from '@/dominio/seguranca/Permissao'

const LIMITE_MOTIVO_EVENTO = 160

export function resumirMotivoDeFerramenta(motivo: string, segredos: readonly string[]): string {
  const limpo = ocultarSegredos(motivo, segredos).replace(/\s+/g, ' ').trim()
  return limpo.length > LIMITE_MOTIVO_EVENTO
    ? `${limpo.slice(0, LIMITE_MOTIVO_EVENTO - 1)}…`
    : limpo
}

export function formatarErrosDeValidacao(problemas: readonly z.core.$ZodIssue[]): string {
  return problemas
    .map((item) => {
      const campo = item.path.length > 0 ? item.path.join('.') : 'argumentos'
      const esperado = 'expected' in item ? ` (esperado: ${String(item.expected)})` : ''
      return `${campo}: ${item.message}${esperado}`
    })
    .join('; ')
}

export function montarConsultaDePermissao(
  nome: string,
  argumentos: Readonly<Record<string, unknown>>,
  segredos: readonly string[],
): ConsultaDePermissao {
  if (typeof argumentos.comando === 'string') {
    const comandoSeguro = ocultarSegredos(argumentos.comando, segredos)
    return {
      ferramenta: nome,
      tipoDeAlvo: 'comando',
      alvo: argumentos.comando,
      detalhe: comandoSeguro,
    }
  }
  if (typeof argumentos.caminho === 'string') {
    return {
      ferramenta: nome,
      tipoDeAlvo: 'caminho',
      alvo: argumentos.caminho,
      detalhe: argumentos.caminho,
    }
  }
  return { ferramenta: nome, tipoDeAlvo: 'caminho', alvo: '.', detalhe: nome }
}
