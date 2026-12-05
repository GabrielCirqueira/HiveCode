import { z } from 'zod'
import { ConfiguracaoInvalida } from '@/dominio/erros/ConfiguracaoInvalida'
import type {
  ConfiguracaoDeProvedor,
  ConfiguracaoDoHivecode,
} from '@/dominio/provedores/Configuracao'

const PADRAO_VARIAVEL_DE_AMBIENTE = /^[A-Z][A-Z0-9_]*$/

const EsquemaDeUrlHttp = z
  .url('deve ser uma URL válida')
  .refine(
    (valor) => valor.startsWith('https://') || valor.startsWith('http://'),
    'deve começar com http:// ou https://',
  )

const EsquemaDeProvedor = z.object({
  id: z.string().trim().min(1, 'id não pode ser vazio'),
  urlBase: EsquemaDeUrlHttp,
  modelo: z.string().trim().min(1, 'modelo não pode ser vazio'),
  variavelDaChave: z
    .string()
    .regex(PADRAO_VARIAVEL_DE_AMBIENTE, 'use letras maiúsculas, números e sublinhado'),
  prioridade: z.number().int('prioridade deve ser inteira').positive('prioridade deve ser > 0'),
  tipoDeCota: z.enum(['minuto', 'hora', 'dia', 'mes', 'credito_unico']),
  privacidade: z.enum(['nao_treina', 'pode_treinar']),
  ligado: z.boolean().optional(),
  suportaFerramentas: z.boolean().optional(),
  qualidade: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  limiteDeContexto: z
    .number()
    .int('limiteDeContexto deve ser inteiro')
    .positive('limiteDeContexto deve ser > 0')
    .optional(),
  limiteDeTokensPorRequisicao: z
    .number()
    .int('limiteDeTokensPorRequisicao deve ser inteiro')
    .positive('limiteDeTokensPorRequisicao deve ser > 0')
    .optional(),
  limiteDeTokensPorMinuto: z
    .number()
    .int('limiteDeTokensPorMinuto deve ser inteiro')
    .positive('limiteDeTokensPorMinuto deve ser > 0')
    .optional(),
})

const EsquemaDaConfiguracao = z
  .object({
    provedores: z.array(EsquemaDeProvedor).min(1, 'informe ao menos um provedor'),
  })
  .superRefine((dados, contexto) => {
    const vistos = new Set<string>()
    for (let indice = 0; indice < dados.provedores.length; indice++) {
      const provedor = dados.provedores[indice]
      if (!provedor) {
        continue
      }
      if (vistos.has(provedor.id)) {
        contexto.addIssue({
          code: 'custom',
          path: ['provedores', indice, 'id'],
          message: `id de provedor duplicado: "${provedor.id}"`,
        })
      }
      vistos.add(provedor.id)
    }
  })

type DadosDeProvedorValidado = z.infer<typeof EsquemaDeProvedor>

function normalizarProvedor(provedor: DadosDeProvedorValidado): ConfiguracaoDeProvedor {
  const ligadoPadrao = provedor.privacidade === 'nao_treina'
  return {
    id: provedor.id,
    urlBase: provedor.urlBase.replace(/\/+$/, ''),
    modelo: provedor.modelo,
    variavelDaChave: provedor.variavelDaChave,
    prioridade: provedor.prioridade,
    tipoDeCota: provedor.tipoDeCota,
    privacidade: provedor.privacidade,
    ligado: provedor.ligado ?? ligadoPadrao,
    suportaFerramentas: provedor.suportaFerramentas ?? true,
    ...(provedor.limiteDeContexto !== undefined
      ? { limiteDeContexto: provedor.limiteDeContexto }
      : {}),
    ...(provedor.qualidade !== undefined ? { qualidade: provedor.qualidade } : {}),
    ...(provedor.limiteDeTokensPorRequisicao !== undefined
      ? { limiteDeTokensPorRequisicao: provedor.limiteDeTokensPorRequisicao }
      : {}),
    ...(provedor.limiteDeTokensPorMinuto !== undefined
      ? { limiteDeTokensPorMinuto: provedor.limiteDeTokensPorMinuto }
      : {}),
  }
}

function formatarProblemas(problemas: readonly z.core.$ZodIssue[]): readonly string[] {
  return problemas.map((problema) => {
    const caminho = problema.path.length > 0 ? problema.path.join('.') : 'raiz'
    return `${caminho}: ${problema.message}`
  })
}

export function validarConfiguracao(
  dados: unknown,
  origem = 'configuracao',
): ConfiguracaoDoHivecode {
  const resultado = EsquemaDaConfiguracao.safeParse(dados)
  if (!resultado.success) {
    throw ConfiguracaoInvalida.camposInvalidos(origem, formatarProblemas(resultado.error.issues))
  }
  return {
    provedores: resultado.data.provedores.map(normalizarProvedor),
  }
}
