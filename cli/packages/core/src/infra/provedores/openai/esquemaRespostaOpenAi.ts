import { z } from 'zod'
import type { ChamadaDeFerramenta } from '@/dominio/conversa/ChamadaDeFerramenta'
import type { RespostaDeConversa, UsoDeTokens } from '@/dominio/conversa/Conversa'
import { ErroDeComunicacaoComProvedor } from '@/dominio/erros/ErroDeComunicacaoComProvedor'

const EsquemaDeUsoOpenAi = z.object({
  prompt_tokens: z.number().int().nonnegative().nullable().optional(),
  completion_tokens: z.number().int().nonnegative().nullable().optional(),
})

const EsquemaDeChamadaCompletaOpenAi = z.object({
  id: z.string().min(1),
  function: z.object({
    name: z.string().min(1),
    arguments: z.string(),
  }),
  extra_content: z.record(z.string(), z.unknown()).optional(),
})

const EsquemaDeRespostaOpenAi = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().nullable().optional(),
          tool_calls: z.array(EsquemaDeChamadaCompletaOpenAi).nullable().optional(),
        }),
      }),
    )
    .min(1),
  usage: EsquemaDeUsoOpenAi.nullable().optional(),
})

export const EsquemaDeEventoSseOpenAi = z.object({
  choices: z
    .array(
      z.object({
        delta: z
          .object({
            content: z.string().nullable().optional(),
            tool_calls: z
              .array(
                z.object({
                  index: z.number().int().nonnegative().optional(),
                  id: z.string().optional(),
                  function: z
                    .object({
                      name: z.string().optional(),
                      arguments: z.string().optional(),
                    })
                    .optional(),
                  extra_content: z.record(z.string(), z.unknown()).optional(),
                }),
              )
              .nullable()
              .optional(),
          })
          .optional(),
        finish_reason: z.string().nullable().optional(),
      }),
    )
    .optional(),
  usage: EsquemaDeUsoOpenAi.nullable().optional(),
})

type UsoOpenAiBruto = z.infer<typeof EsquemaDeUsoOpenAi>

export function extrairUsoDeTokens(
  uso: UsoOpenAiBruto | null | undefined,
): UsoDeTokens | undefined {
  if (!uso) {
    return undefined
  }
  if (uso.prompt_tokens == null && uso.completion_tokens == null) {
    return undefined
  }
  return {
    entrada: uso.prompt_tokens ?? 0,
    saida: uso.completion_tokens ?? 0,
  }
}

export function interpretarArgumentosDeFerramenta(
  bruto: string,
  provedorId: string,
  nomeDaFerramenta: string,
): Readonly<Record<string, unknown>> {
  const aparado = bruto.trim()
  if (aparado.length === 0) {
    return {}
  }
  let analisado: unknown
  try {
    analisado = JSON.parse(aparado)
  } catch (erro) {
    const motivo = erro instanceof Error ? erro.message : 'JSON malformado'
    throw ErroDeComunicacaoComProvedor.respostaInvalida(
      provedorId,
      `argumentos inválidos na ferramenta "${nomeDaFerramenta}": ${motivo}`,
    )
  }
  if (analisado === null || typeof analisado !== 'object' || Array.isArray(analisado)) {
    throw ErroDeComunicacaoComProvedor.respostaInvalida(
      provedorId,
      `argumentos da ferramenta "${nomeDaFerramenta}" devem ser um objeto JSON`,
    )
  }
  return analisado as Readonly<Record<string, unknown>>
}

export function extrairRespostaDeJsonOpenAi(
  dados: unknown,
  provedorId: string,
): RespostaDeConversa {
  const validado = EsquemaDeRespostaOpenAi.safeParse(dados)
  if (!validado.success) {
    const detalhe = validado.error.issues.map((item) => item.message).join('; ')
    throw ErroDeComunicacaoComProvedor.respostaInvalida(provedorId, detalhe)
  }
  const primeiraEscolha = validado.data.choices[0]
  if (!primeiraEscolha) {
    throw ErroDeComunicacaoComProvedor.respostaInvalida(provedorId, 'choices vazio')
  }
  const chamadas: ChamadaDeFerramenta[] = (primeiraEscolha.message.tool_calls ?? []).map(
    (chamada) => ({
      id: chamada.id,
      nome: chamada.function.name,
      argumentos: interpretarArgumentosDeFerramenta(
        chamada.function.arguments,
        provedorId,
        chamada.function.name,
      ),
      ...(chamada.extra_content !== undefined
        ? { metadadosDoProvedor: chamada.extra_content }
        : {}),
    }),
  )
  const uso = extrairUsoDeTokens(validado.data.usage)
  const resposta: RespostaDeConversa = {
    texto: primeiraEscolha.message.content ?? '',
    chamadas,
    provedorId,
  }
  return uso ? { ...resposta, uso } : resposta
}
