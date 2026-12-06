import { z } from 'zod'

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

export const EsquemaRespostaConfiguracao = z.object({
  success: z.literal(true),
  data: z.object({
    versao: z.string().min(1),
    provedores: z.array(EsquemaProvedorSincronizado),
  }),
})
