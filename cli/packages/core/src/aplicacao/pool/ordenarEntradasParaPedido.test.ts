import { describe, expect, it } from 'bun:test'
import { ordenarEntradasParaPedido } from '@/aplicacao/pool/ordenarEntradasParaPedido'
import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'

function criarEntrada(
  id: string,
  modelo: string,
  prioridade: number,
  extras: Partial<ConfiguracaoDeProvedor> = {},
) {
  return {
    configuracao: {
      id,
      urlBase: `https://${id}.example.com/v1`,
      modelo,
      variavelDaChave: `${id.toUpperCase()}_KEY`,
      prioridade,
      tipoDeCota: 'dia' as const,
      privacidade: 'nao_treina' as const,
      ligado: true,
      origem: 'web' as const,
      ...extras,
    },
  }
}

describe('ordenarEntradasParaPedido', () => {
  it('obedece_ordem_sincronizada_da_web_mas_rebaixa_roteador_dinamico', () => {
    const entradas = [
      criarEntrada('openrouter', 'openrouter/free', 1),
      criarEntrada('mistral', 'devstral-2', 2, { qualidade: 2 }),
      criarEntrada('groq', 'llama-3.3-70b', 3, { qualidade: 3 }),
    ]

    const ordenadas = ordenarEntradasParaPedido(entradas, true)
    expect(ordenadas.map((e) => e.configuracao.id)).toEqual(['mistral', 'groq', 'openrouter'])
  })

  it('mantem_preferencia_fixada_pelo_comando_modelo_na_sessao', () => {
    const entradas = [
      criarEntrada('groq', 'llama-3.3-70b', 1),
      criarEntrada('cerebras', 'qwen-3-32b', 2),
    ]

    const ordenadas = ordenarEntradasParaPedido(entradas, true, 'cerebras')
    expect(ordenadas[0]?.configuracao.id).toBe('cerebras')
  })
})
