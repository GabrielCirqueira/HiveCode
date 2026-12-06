import { z } from 'zod'
import type { PreferenciasSincronizadas } from '@/dominio/configuracao/PreferenciasDoCli'

export const EsquemaErroDoServidor = z.object({
  success: z.literal(false).optional(),
  error: z.string().min(1).optional(),
  code: z.string().min(1).optional(),
})

export const EsquemaRespostaSaude = z.object({
  success: z.literal(true),
  data: z.object({
    versao: z.string().min(1),
    ambiente: z.string().min(1),
    apiVersao: z.string().min(1),
    versaoMinimaCli: z.string().min(1).optional(),
    agoraUtc: z.string().min(1).optional(),
  }),
})

export const EsquemaRespostaParear = z.object({
  success: z.literal(true),
  data: z.object({
    credencial: z.string().startsWith('hvc_'),
    email: z.string().email(),
    dispositivo: z.object({
      uuid: z.string().min(1),
      nome: z.string().min(1),
    }),
  }),
})

export const EsquemaRespostaDispositivoEu = z.object({
  success: z.literal(true),
  data: z.object({
    dispositivo: z.object({
      uuid: z.string().min(1),
      nome: z.string().min(1),
      sistema: z.string().min(1),
      versaoDoCli: z.string().min(1),
    }),
    conta: z.object({
      email: z.string().email(),
      nome: z.string().min(1),
    }),
  }),
})

const EsquemaProvedorSincronizado = z.object({
  slug: z.string().min(1),
  urlBase: z.string().min(1),
  formato: z.enum(['openai', 'gemini', 'cohere']),
  modelo: z.string().min(1),
  chave: z.string().min(1),
  prioridade: z.number().int().positive(),
  ligado: z.boolean(),
  privacidade: z.enum(['nao_treina', 'pode_treinar', 'exige_aceite']),
  suportaFerramentas: z.boolean(),
  contexto: z.number().int().positive().optional(),
})

export const EsquemaRespostaMetadados = z.object({
  success: z.literal(true),
  data: z.object({
    uuid: z.string().min(1),
  }),
})

export const EsquemaRespostaIngestao = z.object({
  success: z.literal(true),
  data: z.object({
    aceitos: z.number().int().nonnegative(),
    ultimaSequencia: z.number().int(),
  }),
})

const EsquemaPreferenciasDoCli = z.object({
  verificacaoQuando: z.enum(['apos_editar', 'nunca']).optional(),
  limiteDePassos: z.number().int().positive().max(100).optional(),
  idioma: z.enum(['pt', 'en']).optional(),
  sincronizarSessoes: z.boolean().optional(),
  relatorioExcluir: z.array(z.string()).optional(),
  aprovacaoDeLeitura: z.enum(['perguntar', 'sempre', 'nunca']).optional(),
})

export const EsquemaRespostaConfiguracao = z.object({
  success: z.literal(true),
  data: z.object({
    versao: z.string().min(1),
    provedores: z.array(EsquemaProvedorSincronizado),
    preferencias: EsquemaPreferenciasDoCli.optional(),
  }),
})

export function preferenciasSincronizadas(
  preferencias: z.infer<typeof EsquemaPreferenciasDoCli>,
): PreferenciasSincronizadas {
  return {
    ...(preferencias.verificacaoQuando !== undefined
      ? { verificacaoQuando: preferencias.verificacaoQuando }
      : {}),
    ...(preferencias.limiteDePassos !== undefined
      ? { limiteDePassos: preferencias.limiteDePassos }
      : {}),
    ...(preferencias.idioma !== undefined ? { idioma: preferencias.idioma } : {}),
    ...(preferencias.sincronizarSessoes !== undefined
      ? { sincronizarSessoes: preferencias.sincronizarSessoes }
      : {}),
    ...(preferencias.relatorioExcluir !== undefined
      ? { relatorioExcluir: preferencias.relatorioExcluir }
      : {}),
    ...(preferencias.aprovacaoDeLeitura !== undefined
      ? { aprovacaoDeLeitura: preferencias.aprovacaoDeLeitura }
      : {}),
  }
}
