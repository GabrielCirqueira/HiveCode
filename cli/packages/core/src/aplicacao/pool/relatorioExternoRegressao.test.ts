import { describe, expect, it } from 'bun:test'
import { PoolDeProvedores } from '@/aplicacao/pool/PoolDeProvedores'
import { RepositorioDeEstadoEmMemoria } from '@/infra/provedores/estado/RepositorioDeEstadoEmMemoria'
import { ClienteOpenAiCompativel } from '@/infra/provedores/openai/ClienteOpenAiCompativel'
import { extrairResetDeCabecalhos } from '@/infra/provedores/openai/extrairResetDeCabecalhos'
import { RelogioFalso } from '@/suporte-de-testes/sistema/RelogioFalso'

describe('Regressão — Relatório Externo (Tópico 77)', () => {
  it('reproduz_item_1_cancelar_com_abort_nao_pode_envenenar_o_pool_nem_registrar_erro', async () => {
    const relogio = new RelogioFalso(new Date('2026-01-01T12:00:00.000Z'))
    const repoEstado = new RepositorioDeEstadoEmMemoria()
    const usosRegistrados: unknown[] = []
    const controlador = new AbortController()

    const cliente = new ClienteOpenAiCompativel({
      id: 'groq',
      urlBase: 'https://api.groq.com/openai/v1',
      modelo: 'qwen',
      chaveDeApi: 'chave',
      relogio,
      buscarHttp: (async () => {
        controlador.abort()
        throw new DOMException('Aborted', 'AbortError')
      }) as unknown as typeof fetch,
    })

    const pool = new PoolDeProvedores({
      entradas: [
        {
          configuracao: {
            id: 'groq',
            urlBase: 'https://api.groq.com/openai/v1',
            modelo: 'qwen',
            variavelDaChave: 'GROQ_API_KEY',
            prioridade: 1,
            tipoDeCota: 'dia',
            privacidade: 'nao_treina',
            ligado: true,
            suportaFerramentas: true,
          },
          cliente,
        },
      ],
      repositorioDeEstado: repoEstado,
      relogio,
      registradorDeUso: {
        async registrar(reg) {
          usosRegistrados.push(reg)
        },
      },
    })

    await expect(
      pool.conversar({
        mensagens: [{ papel: 'usuario', conteudo: 'oi' }],
        sinalDeCancelamento: controlador.signal,
      }),
    ).rejects.toThrow(/cancelad/i)

    const estado = await repoEstado.obter('groq')
    expect(estado.situacao).toBe('disponivel')
    expect(usosRegistrados).toHaveLength(0)
  })

  it('reproduz_item_5_epoch_em_milissegundos_do_openrouter_normalizado_com_limites', () => {
    const agoraMs = Date.parse('2026-01-01T12:00:00.000Z')
    const resetMs = agoraMs + 45_000
    const headers = new Headers({ 'x-ratelimit-reset': String(resetMs) })
    const iso = extrairResetDeCabecalhos(headers, agoraMs)
    expect(iso).toBe(new Date(resetMs).toISOString())

    const muitoDistante = new Headers({ 'x-ratelimit-reset': String(agoraMs + 48 * 3_600_000) })
    const isoLimitado = extrairResetDeCabecalhos(muitoDistante, agoraMs)
    expect(isoLimitado).toBe(new Date(agoraMs + 24 * 3_600_000).toISOString())
  })
})
