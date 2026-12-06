import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { ConfiguracaoInvalida } from '@/dominio/erros/ConfiguracaoInvalida'
import type { ConfiguracaoDeProjeto } from '@/dominio/projeto/ConfiguracaoDeProjeto'

const TEMPO_LIMITE_VERIFICACAO_PADRAO_MS = 180_000
const RODADAS_DE_CORRECAO_PADRAO = 2

const EsquemaDeVerificacao = z.object({
  comandos: z.array(z.string().trim().min(1)).default([]),
  quando: z.enum(['apos_editar', 'nunca']).default('apos_editar'),
  tempoLimiteMs: z.number().int().positive().default(TEMPO_LIMITE_VERIFICACAO_PADRAO_MS),
  rodadasDeCorrecao: z.number().int().min(0).max(5).default(RODADAS_DE_CORRECAO_PADRAO),
})

const EsquemaDeAmbiente = z.object({
  permitir: z.array(z.string().trim().min(1)).default([]),
})

const EsquemaDeRelatorio = z.object({
  excluir: z.array(z.string().trim().min(1)).default(['.env*', '*.pem', '*.key', 'id_rsa*']),
})

const EsquemaDeConfiguracaoDeProjeto = z.object({
  verificacao: EsquemaDeVerificacao.optional(),
  ambiente: EsquemaDeAmbiente.optional(),
  limiteDePassos: z.number().int().positive().max(100).optional(),
  relatorio: EsquemaDeRelatorio.optional(),
})

export function validarConfiguracaoDeProjeto(
  dados: unknown,
  origem = 'hivecode.json',
): ConfiguracaoDeProjeto {
  const resultado = EsquemaDeConfiguracaoDeProjeto.safeParse(dados)
  if (!resultado.success) {
    const problemas = resultado.error.issues.map(
      (i) => `${i.path.join('.') || 'raiz'}: ${i.message}`,
    )
    throw ConfiguracaoInvalida.camposInvalidos(origem, problemas)
  }
  return {
    ...(resultado.data.verificacao !== undefined
      ? { verificacao: resultado.data.verificacao }
      : {}),
    ...(resultado.data.ambiente !== undefined ? { ambiente: resultado.data.ambiente } : {}),
    ...(resultado.data.limiteDePassos !== undefined
      ? { limiteDePassos: resultado.data.limiteDePassos }
      : {}),
    ...(resultado.data.relatorio !== undefined ? { relatorio: resultado.data.relatorio } : {}),
  }
}

export function carregarConfiguracaoDeProjeto(diretorioDoProjeto: string): ConfiguracaoDeProjeto {
  const caminho = join(diretorioDoProjeto, 'hivecode.json')
  if (!existsSync(caminho)) {
    return {}
  }
  const conteudo = readFileSync(caminho, 'utf8')
  let bruto: unknown
  try {
    bruto = JSON.parse(conteudo)
  } catch (erro) {
    const motivo = erro instanceof Error ? erro.message : 'JSON inválido'
    throw ConfiguracaoInvalida.jsonInvalido(caminho, motivo)
  }
  return validarConfiguracaoDeProjeto(bruto, caminho)
}
