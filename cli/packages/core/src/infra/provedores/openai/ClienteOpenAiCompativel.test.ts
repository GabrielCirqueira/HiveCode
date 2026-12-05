import { afterAll, beforeAll, describe, expect, it } from 'bun:test'
import { ChaveDeProvedorInvalida } from '@/dominio/erros/ChaveDeProvedorInvalida'
import { ErroDeComunicacaoComProvedor } from '@/dominio/erros/ErroDeComunicacaoComProvedor'
import { LimiteDoProvedorAtingido } from '@/dominio/erros/LimiteDoProvedorAtingido'
import { ClienteOpenAiCompativel } from '@/infra/provedores/openai/ClienteOpenAiCompativel'
import { RelogioFalso } from '@/suporte-de-testes/sistema/RelogioFalso'

type ManipuladorDeRota = (requisicao: Request) => Response | Promise<Response>

let manipuladorAtual: ManipuladorDeRota = () => new Response('ok')
let servidor: ReturnType<typeof Bun.serve>
let urlBaseDoServidor = ''

function criarFluxoEmPartes(partes: readonly string[], falharAoFinal = false): ReadableStream {
  const codificador = new TextEncoder()
  return new ReadableStream<Uint8Array>({
    start(controlador) {
      for (const parte of partes) {
        controlador.enqueue(codificador.encode(parte))
      }
      if (falharAoFinal) {
        controlador.error(new Error('conexão reiniciada pelo par'))
        return
      }
      controlador.close()
    },
  })
}

function criarCliente(
  sobrescrita: Partial<ConstructorParameters<typeof ClienteOpenAiCompativel>[0]> = {},
) {
  return new ClienteOpenAiCompativel({
    id: 'provedor-teste',
    urlBase: urlBaseDoServidor,
    modelo: 'modelo-teste',
    chaveDeApi: 'chave-super-secreta-999',
    tempoLimiteMs: 2_000,
    relogio: new RelogioFalso(Date.UTC(2026, 0, 1, 12, 0, 0)),
    ...sobrescrita,
  })
}

beforeAll(() => {
  servidor = Bun.serve({
    port: 0,
    fetch(requisicao) {
      return manipuladorAtual(requisicao)
    },
  })
  urlBaseDoServidor = `http://127.0.0.1:${servidor.port}/v1`
})

afterAll(() => {
  servidor.stop(true)
})

describe('ClienteOpenAiCompativel (servidor falso)', () => {
  it('envia_cabecalho_mensagens_e_ferramentas_e_le_resposta_json_com_tool_calls', async () => {
    let autorizacaoRecebida = ''
    let caminhoRecebido = ''
    let corpoRecebido: Record<string, unknown> = {}

    manipuladorAtual = async (requisicao) => {
      autorizacaoRecebida = requisicao.headers.get('authorization') ?? ''
      caminhoRecebido = new URL(requisicao.url).pathname
      corpoRecebido = (await requisicao.json()) as Record<string, unknown>
      return Response.json({
        choices: [
          {
            message: {
              content: 'Vou ler o arquivo.',
              tool_calls: [
                {
                  id: 'call_1',
                  type: 'function',
                  function: {
                    name: 'lerArquivo',
                    arguments: '{"caminho":"src/index.ts","inicio":1}',
                  },
                },
              ],
            },
          },
        ],
        usage: { prompt_tokens: 120, completion_tokens: 35 },
      })
    }

    const cliente = criarCliente()
    const resposta = await cliente.conversar({
      mensagens: [
        { papel: 'sistema', conteudo: 'Você é um agente.' },
        { papel: 'usuario', conteudo: 'Leia src/index.ts' },
        {
          papel: 'assistente',
          conteudo: '',
          chamadasDeFerramenta: [
            { id: 'call_prev', nome: 'listarArquivos', argumentos: { caminho: '.' } },
          ],
        },
        { papel: 'ferramenta', conteudo: 'src/index.ts', chamadaId: 'call_prev' },
      ],
      ferramentas: [
        {
          nome: 'lerArquivo',
          descricao: 'Lê um arquivo do projeto.',
          parametrosJson: { type: 'object', properties: { caminho: { type: 'string' } } },
        },
      ],
    })

    expect(caminhoRecebido).toBe('/v1/chat/completions')
    expect(autorizacaoRecebida).toBe('Bearer chave-super-secreta-999')
    expect(corpoRecebido.model).toBe('modelo-teste')
    expect(corpoRecebido.stream).toBe(false)
    expect(Array.isArray(corpoRecebido.tools)).toBe(true)
    expect(resposta).toEqual({
      texto: 'Vou ler o arquivo.',
      chamadas: [
        {
          id: 'call_1',
          nome: 'lerArquivo',
          argumentos: { caminho: 'src/index.ts', inicio: 1 },
        },
      ],
      uso: { entrada: 120, saida: 35 },
      provedorId: 'provedor-teste',
    })
  })

  it('mapeia_401_para_chave_invalida_e_429_para_limite_com_reset_em_utc', async () => {
    manipuladorAtual = () => new Response('unauthorized', { status: 401 })
    const cliente = criarCliente()

    await expect(
      cliente.conversar({ mensagens: [{ papel: 'usuario', conteudo: 'oi' }] }),
    ).rejects.toBeInstanceOf(ChaveDeProvedorInvalida)

    manipuladorAtual = () =>
      new Response('rate limit', {
        status: 429,
        headers: { 'retry-after': '120' },
      })

    let erroLimite: unknown
    try {
      await cliente.conversar({ mensagens: [{ papel: 'usuario', conteudo: 'oi' }] })
    } catch (erro) {
      erroLimite = erro
    }

    expect(erroLimite).toBeInstanceOf(LimiteDoProvedorAtingido)
    expect((erroLimite as LimiteDoProvedorAtingido).resetEmUtc).toBe('2026-01-01T12:02:00.000Z')
  })

  it('oculta_chave_em_erro_http_500_e_respeita_timeout', async () => {
    manipuladorAtual = () =>
      new Response('falha interna para chave-super-secreta-999', { status: 500 })

    const cliente = criarCliente()
    let erroHttp: unknown
    try {
      await cliente.conversar({ mensagens: [{ papel: 'usuario', conteudo: 'oi' }] })
    } catch (erro) {
      erroHttp = erro
    }

    expect(erroHttp).toBeInstanceOf(ErroDeComunicacaoComProvedor)
    const tipado = erroHttp as ErroDeComunicacaoComProvedor
    expect(tipado.statusHttp).toBe(500)
    expect(tipado.ehTemporario).toBe(true)
    expect(tipado.message).not.toContain('chave-super-secreta-999')
    expect(tipado.message).toContain('[REDIGIDO]')

    manipuladorAtual = async () => {
      await Bun.sleep(200)
      return Response.json({ choices: [{ message: { content: 'tarde demais' } }] })
    }

    const clienteRapido = criarCliente({ tempoLimiteMs: 40 })
    await expect(
      clienteRapido.conversar({ mensagens: [{ papel: 'usuario', conteudo: 'oi' }] }),
    ).rejects.toMatchObject({
      name: 'ErroDeComunicacaoComProvedor',
      ehTemporario: true,
    })
  })

  it('emite_trechos_em_streaming_sse_e_monta_tool_calls_fragmentados', async () => {
    manipuladorAtual = async (requisicao) => {
      const corpo = (await requisicao.json()) as Record<string, unknown>
      expect(corpo.stream).toBe(true)
      const fluxo = criarFluxoEmPartes([
        ': comentario sse ignorado\n\n',
        'data: {"choices":[{"delta":{"content":"Olá "}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"mundo',
        '!"}}]}\n\n',
        'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_a","function":{"name":"lerArquivo","arguments":"{\\"cam"}}]}}]}\n\n',
        'data: {"choices":[{"delta":{"tool_calls":[{"index":1,"id":"call_b","function":{"name":"buscarTexto","arguments":"{\\"padrao\\":\\"foo\\"}"}}]}}]}\n\n',
        'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"inho\\":\\"README.md\\"}"}}]}}]}\n\n',
        'data: {"choices":[{"delta":{},"finish_reason":"tool_calls"}],"usage":{"prompt_tokens":80,"completion_tokens":20}}\n\n',
        'data: [DONE]\n\n',
      ])
      return new Response(fluxo, {
        headers: { 'Content-Type': 'text/event-stream' },
      })
    }

    const trechosRecebidos: string[] = []
    const cliente = criarCliente()
    const resposta = await cliente.conversar({
      mensagens: [{ papel: 'usuario', conteudo: 'analise' }],
      aoReceberTrecho: (trecho) => {
        trechosRecebidos.push(trecho)
      },
    })

    expect(trechosRecebidos).toEqual(['Olá ', 'mundo!'])
    expect(resposta).toEqual({
      texto: 'Olá mundo!',
      chamadas: [
        { id: 'call_a', nome: 'lerArquivo', argumentos: { caminho: 'README.md' } },
        { id: 'call_b', nome: 'buscarTexto', argumentos: { padrao: 'foo' } },
      ],
      uso: { entrada: 80, saida: 20 },
      provedorId: 'provedor-teste',
    })
  })

  it('trata_queda_no_meio_do_streaming_sse_como_erro_temporario', async () => {
    manipuladorAtual = () => {
      const fluxoIncompleto = criarFluxoEmPartes([
        'data: {"choices":[{"delta":{"content":"começo"}}]}\n\n',
      ])
      return new Response(fluxoIncompleto, {
        headers: { 'Content-Type': 'text/event-stream' },
      })
    }

    const cliente = criarCliente()
    await expect(
      cliente.conversar({
        mensagens: [{ papel: 'usuario', conteudo: 'oi' }],
        aoReceberTrecho: () => {},
      }),
    ).rejects.toMatchObject({
      name: 'ErroDeComunicacaoComProvedor',
      ehTemporario: true,
    })

    const clienteComErroDeLeitura = criarCliente({
      buscarHttp: (async () =>
        new Response(
          criarFluxoEmPartes(['data: {"choices":[{"delta":{"content":"metade"}}]}\n\n'], true),
          { headers: { 'Content-Type': 'text/event-stream' } },
        )) as unknown as typeof fetch,
    })

    await expect(
      clienteComErroDeLeitura.conversar({
        mensagens: [{ papel: 'usuario', conteudo: 'oi' }],
        aoReceberTrecho: () => {},
      }),
    ).rejects.toMatchObject({
      name: 'ErroDeComunicacaoComProvedor',
      ehTemporario: true,
    })
  })

  it('rejeita_json_invalido_em_resposta_nao_streaming_e_em_evento_sse_truncado', async () => {
    manipuladorAtual = () =>
      Response.json({
        choices: [
          {
            message: {
              content: '',
              tool_calls: [
                { id: 'call_1', function: { name: 'lerArquivo', arguments: '{quebrado' } },
              ],
            },
          },
        ],
      })

    const cliente = criarCliente()
    await expect(
      cliente.conversar({ mensagens: [{ papel: 'usuario', conteudo: 'oi' }] }),
    ).rejects.toMatchObject({
      name: 'ErroDeComunicacaoComProvedor',
      ehTemporario: false,
    })

    manipuladorAtual = () => {
      const fluxoTruncado = criarFluxoEmPartes(['data: {"choices":[{"delta":{"content":"trun'])
      return new Response(fluxoTruncado, {
        headers: { 'Content-Type': 'text/event-stream' },
      })
    }

    await expect(
      cliente.conversar({
        mensagens: [{ papel: 'usuario', conteudo: 'oi' }],
        aoReceberTrecho: () => {},
      }),
    ).rejects.toMatchObject({
      name: 'ErroDeComunicacaoComProvedor',
      ehTemporario: true,
    })
  })

  it('preserva_extra_content_no_mesmo_provedor_e_remove_ao_trocar_de_provedor', async () => {
    const corposRecebidos: Record<string, unknown>[] = []
    let chamadaNumero = 0
    manipuladorAtual = async (requisicao) => {
      const corpo = (await requisicao.json()) as Record<string, unknown>
      corposRecebidos.push(corpo)
      chamadaNumero++
      if (chamadaNumero === 1) {
        return Response.json({
          choices: [
            {
              message: {
                content: '',
                tool_calls: [
                  {
                    id: 'call_gem_1',
                    type: 'function',
                    function: { name: 'eco', arguments: '{"texto":"ok"}' },
                    extra_content: { google: { thought_signature: 'SIG_ABC_123' } },
                  },
                ],
              },
            },
          ],
        })
      }
      const mensagens = corpo.messages as Array<{
        tool_calls?: Array<{ extra_content?: { google?: { thought_signature?: string } } }>
      }>
      const assinatura = mensagens[1]?.tool_calls?.[0]?.extra_content?.google?.thought_signature
      if (chamadaNumero === 2 && assinatura !== 'SIG_ABC_123') {
        return new Response('Function call is missing a thought_signature', { status: 400 })
      }
      return Response.json({ choices: [{ message: { content: 'concluído' } }] })
    }

    const gemini = criarCliente({ id: 'google-ai-studio' })
    const primeira = await gemini.conversar({
      mensagens: [{ papel: 'usuario', conteudo: 'chame eco' }],
    })
    expect(primeira.provedorId).toBe('google-ai-studio')
    expect(primeira.chamadas[0]?.metadadosDoProvedor).toEqual({
      google: { thought_signature: 'SIG_ABC_123' },
    })

    const historico = [
      { papel: 'usuario' as const, conteudo: 'chame eco' },
      {
        papel: 'assistente' as const,
        conteudo: '',
        chamadasDeFerramenta: primeira.chamadas,
        provedorId: 'google-ai-studio',
      },
      { papel: 'ferramenta' as const, chamadaId: 'call_gem_1', conteudo: 'ok' },
    ]
    const segunda = await gemini.conversar({ mensagens: historico })
    expect(segunda.texto).toBe('concluído')

    const groq = criarCliente({ id: 'groq' })
    await groq.conversar({ mensagens: historico })
    const corpoGroq = corposRecebidos[2] as {
      messages: Array<{ tool_calls?: Array<Record<string, unknown>> }>
    }
    expect(corpoGroq.messages[1]?.tool_calls?.[0]?.extra_content).toBeUndefined()
  })

  it('acumula_extra_content_em_fragmento_separado_no_streaming_sse', async () => {
    manipuladorAtual = () => {
      const partes = [
        'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"id":"call_s1","function":{"name":"eco","arguments":"{\\"texto\\":"}}]}}]}\n\n',
        'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"function":{"arguments":"\\"ok\\"}"}}]}}]}\n\n',
        'data: {"choices":[{"delta":{"tool_calls":[{"index":0,"extra_content":{"google":{"thought_signature":"SIG_STREAM_9"}}}]},"finish_reason":"tool_calls"}]}\n\n',
        'data: [DONE]\n\n',
      ]
      return new Response(criarFluxoEmPartes(partes), {
        headers: { 'Content-Type': 'text/event-stream' },
      })
    }

    const gemini = criarCliente({ id: 'google-ai-studio' })
    const resposta = await gemini.conversar({
      mensagens: [{ papel: 'usuario', conteudo: 'teste' }],
      aoReceberTrecho: () => {},
    })
    expect(resposta.chamadas[0]?.metadadosDoProvedor).toEqual({
      google: { thought_signature: 'SIG_STREAM_9' },
    })
  })
})
