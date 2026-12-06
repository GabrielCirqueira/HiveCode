import { z } from 'zod'
import {
  TIPOS_DE_REGISTRO_DE_SESSAO,
  VERSAO_DO_FORMATO_DE_SESSAO,
} from '@/dominio/sessao/RegistroDeSessao'

const instante = z.string().min(1)
const texto = z.string()
const base = {
  versaoDoFormato: z.literal(VERSAO_DO_FORMATO_DE_SESSAO),
  sequencia: z.number().int().nonnegative(),
  instante,
  truncado: z.boolean().optional(),
  bytesOriginais: z.number().int().nonnegative().optional(),
}

const ambiente = z.object({
  versaoDoCli: z.string().min(1),
  commitDoCli: z.string().min(1).optional(),
  sistema: z.string().min(1),
  bun: z.string().min(1),
  shell: z.string().min(1),
  projeto: z.object({ nome: z.string().min(1) }),
  git: z.object({ branch: z.string().min(1), commit: z.string().min(1) }).optional(),
})

function registro<Tipo extends string, Dados extends z.ZodType>(tipo: Tipo, dados: Dados) {
  return z.object({ ...base, tipo: z.literal(tipo), dados })
}

const EsquemaDoRegistroDeSessao = z.discriminatedUnion('tipo', [
  registro('sessao_iniciada', z.object({ ambiente })),
  registro('mensagem_do_usuario', z.object({ texto })),
  registro('resposta_do_assistente', z.object({ texto })),
  registro(
    'ferramenta_iniciada',
    z.object({
      nome: z.string().min(1),
      argumentos: z.object({
        alvo: z.string().optional(),
        tokensDaChamada: z.number().int().nonnegative().optional(),
      }),
    }),
  ),
  registro(
    'ferramenta_concluida',
    z.object({
      nome: z.string().min(1),
      sucesso: z.boolean(),
      resultado: z.string(),
      duracaoMs: z.number().int().nonnegative().optional(),
    }),
  ),
  registro(
    'arquivo_lido',
    z.object({
      caminho: z.string().min(1),
      tamanho: z.number().int().nonnegative(),
      conteudo: z.string(),
    }),
  ),
  registro('arquivo_alterado', z.object({ caminho: z.string().min(1), diff: z.string() })),
  registro(
    'comando_executado',
    z.object({
      comando: z.string().min(1),
      saida: z.string(),
      codigoDeSaida: z.number().int(),
      duracaoMs: z.number().int().nonnegative(),
    }),
  ),
  registro('aprovacao', z.object({ pedido: z.string().min(1), decisao: z.string().min(1) })),
  registro(
    'provedor_trocado',
    z.object({
      de: z.string().min(1),
      para: z.string().min(1),
      motivo: z.string().min(1),
      voltaEmSegundos: z.number().int().nonnegative().optional(),
    }),
  ),
  registro('erro_ocorrido', z.object({ mensagem: z.string().min(1) })),
  registro('verificacao', z.object({ resultado: z.string() })),
  registro('compactacao', z.object({ resumo: z.string() })),
  registro('comando_slash', z.object({ comando: z.string().min(1) })),
  registro('resposta_reiniciada', z.object({}).strict()),
  registro(
    'uso_de_tokens',
    z.object({
      provedorId: z.string().min(1),
      modelo: z.string().min(1),
      entrada: z.number().int().nonnegative(),
      saida: z.number().int().nonnegative(),
    }),
  ),
  registro(
    'relatorio_enviado',
    z.object({ id: z.string().min(1), pacote: z.unknown().optional() }),
  ),
])

type RegistroDeSessaoValidado = z.output<typeof EsquemaDoRegistroDeSessao>

export type ResultadoDaValidacaoDoRegistro =
  | { readonly ok: true; readonly registro: RegistroDeSessaoValidado }
  | { readonly ok: false; readonly motivos: readonly string[] }

export function validarRegistroDeSessao(entrada: unknown): ResultadoDaValidacaoDoRegistro {
  const resultado = EsquemaDoRegistroDeSessao.safeParse(entrada)
  if (!resultado.success) {
    return {
      ok: false,
      motivos: resultado.error.issues.map(
        (item) => `${item.path.join('.') || 'raiz'}: ${item.message}`,
      ),
    }
  }
  return { ok: true, registro: resultado.data }
}

export function tiposDeRegistroDocumentados(): readonly string[] {
  return TIPOS_DE_REGISTRO_DE_SESSAO
}
