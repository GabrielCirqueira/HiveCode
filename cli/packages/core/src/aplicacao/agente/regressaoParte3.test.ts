import { describe, expect, it } from 'bun:test'
import { LoopDoAgente } from '@/aplicacao/agente/LoopDoAgente'
import { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
import { PoolDeProvedores } from '@/aplicacao/pool/PoolDeProvedores'
import { ErroDeComunicacaoComProvedor } from '@/dominio/erros/ErroDeComunicacaoComProvedor'
import { RequisicaoCancelada } from '@/dominio/erros/RequisicaoCancelada'
import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'
import { construirAmbienteSeguro } from '@/dominio/seguranca/construirAmbienteSeguro'
import { FerramentaEditarArquivo } from '@/infra/ferramentas/escrita/FerramentaEditarArquivo'
import { FerramentaLerArquivo } from '@/infra/ferramentas/leitura/FerramentaLerArquivo'
import { ClienteOpenAiCompativel } from '@/infra/provedores/openai/ClienteOpenAiCompativel'
import { BarramentoDeEventosFalso } from '@/suporte-de-testes/observabilidade/BarramentoDeEventosFalso'
import { ClienteDeProvedorFalso } from '@/suporte-de-testes/provedores/ClienteDeProvedorFalso'
import { RepositorioDeEstadoDosProvedoresFalso } from '@/suporte-de-testes/provedores/RepositorioDeEstadoDosProvedoresFalso'
import { RelogioFalso } from '@/suporte-de-testes/sistema/RelogioFalso'
import { SistemaDeArquivosFalso } from '@/suporte-de-testes/sistema/SistemaDeArquivosFalso'

function criarConfig(id: string, prioridade: number): ConfiguracaoDeProvedor {
  return {
    id,
    urlBase: `https://api.${id}.local/v1`,
    modelo: `modelo-${id}`,
    variavelDaChave: `${id.toUpperCase()}_API_KEY`,
    prioridade,
    tipoDeCota: 'dia',
    privacidade: 'nao_treina',
    ligado: true,
  }
}

describe('regressaoParte3 (defeitos conhecidos tópicos 61 a 77)', () => {
  it('topico_61_troca_em_400_e_404_e_marca_404_inoperante', async () => {
    const repositorio = new RepositorioDeEstadoDosProvedoresFalso()
    const pool = new PoolDeProvedores({
      entradas: [
        {
          configuracao: criarConfig('p404', 1),
          cliente: new ClienteDeProvedorFalso('p404').falharCom(
            ErroDeComunicacaoComProvedor.respostaHttp('p404', 404, 'model not found'),
          ),
        },
        {
          configuracao: criarConfig('p400', 2),
          cliente: new ClienteDeProvedorFalso('p400').falharCom(
            ErroDeComunicacaoComProvedor.respostaHttp('p400', 400, 'invalid tool schema'),
          ),
        },
        {
          configuracao: criarConfig('reserva', 3),
          cliente: new ClienteDeProvedorFalso('reserva').responderCom({
            texto: 'Respondido pelo terceiro provedor.',
            chamadas: [],
          }),
        },
      ],
      repositorioDeEstado: repositorio,
      relogio: new RelogioFalso(),
    })

    const resposta = await pool.conversar({
      mensagens: [{ papel: 'usuario', conteudo: 'teste' }],
    })
    expect(resposta.texto).toBe('Respondido pelo terceiro provedor.')
    expect((await repositorio.obter('p404'))?.situacao).toBe('inoperante')
    expect((await repositorio.obter('p400'))?.situacao).toBe('em_espera')
  })

  it('topico_62_ida_e_volta_de_thought_signature_no_loop_com_servidor_falso', async () => {
    let assinaturaRecebida = ''
    let rodada = 0
    const servidor = Bun.serve({
      port: 0,
      async fetch(req) {
        rodada += 1
        const corpo = (await req.json()) as {
          messages: Array<{
            tool_calls?: Array<{ extra_content?: { google?: { thought_signature?: string } } }>
          }>
        }
        if (rodada === 1) {
          return Response.json({
            choices: [
              {
                message: {
                  content: '',
                  tool_calls: [
                    {
                      id: 'call_gem_1',
                      type: 'function',
                      function: { name: 'lerArquivo', arguments: '{"caminho":"a.ts"}' },
                      extra_content: { google: { thought_signature: 'SIG_REAL_123' } },
                    },
                  ],
                },
              },
            ],
          })
        }
        const msgAssistente = corpo.messages.find((m) => Array.isArray(m.tool_calls))
        assinaturaRecebida =
          msgAssistente?.tool_calls?.[0]?.extra_content?.google?.thought_signature ?? ''
        return Response.json({
          choices: [{ message: { content: 'Concluído com assinatura.' } }],
        })
      },
    })

    try {
      const cliente = new ClienteOpenAiCompativel({
        id: 'google-ai-studio',
        urlBase: `http://127.0.0.1:${servidor.port}`,
        modelo: 'gemini-3.5-flash-lite',
        chaveDeApi: 'chave-teste',
      })
      const arquivos = new SistemaDeArquivosFalso({ 'a.ts': 'export const ok = true\n' })
      const loop = new LoopDoAgente({
        cliente,
        registroDeFerramentas: new RegistroDeFerramentas().registrar(
          new FerramentaLerArquivo({ sistemaDeArquivos: arquivos }),
        ),
        raizDoProjeto: '/projeto',
      })
      const resultado = await loop.executar('leia a.ts')
      expect(resultado.respostaFinal).toBe('Concluído com assinatura.')
      expect(assinaturaRecebida).toBe('SIG_REAL_123')
    } finally {
      servidor.stop(true)
    }
  })

  it('topico_61_64_edicao_seguida_de_falha_no_provedor_conclui_no_proximo', async () => {
    const arquivos = new SistemaDeArquivosFalso({ 'src/app.ts': 'const v = 1\n' })
    const lidos = new Set(['src/app.ts'])
    const primario = new ClienteDeProvedorFalso('google-ai-studio')
      .responderCom({
        texto: 'Editando...',
        chamadas: [
          {
            id: 'c1',
            nome: 'editarArquivo',
            argumentos: {
              caminho: 'src/app.ts',
              textoAntigo: 'const v = 1',
              textoNovo: 'const v = 2',
            },
          },
        ],
      })
      .falharCom(
        ErroDeComunicacaoComProvedor.respostaHttp('google-ai-studio', 400, 'missing signature'),
      )
    const reserva = new ClienteDeProvedorFalso('groq').responderCom({
      texto: 'Edição concluída pelo reserva.',
      chamadas: [],
    })
    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('google-ai-studio', 1), cliente: primario },
        { configuracao: criarConfig('groq', 2), cliente: reserva },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio: new RelogioFalso(),
    })
    const loop = new LoopDoAgente({
      cliente: pool,
      registroDeFerramentas: new RegistroDeFerramentas().registrar(
        new FerramentaEditarArquivo({
          sistemaDeArquivos: arquivos,
          foiLidoNaSessao: (c) => lidos.has(c),
        }),
      ),
      raizDoProjeto: '/projeto',
    })

    const resultado = await loop.executar('atualize v para 2')
    expect(resultado.respostaFinal).toBe('Edição concluída pelo reserva.')
    expect(await arquivos.lerTexto('src/app.ts')).toBe('const v = 2\n')
  })

  it('topico_66_bloqueia_chamada_repetida_com_erro_e_interrompe_em_falhas_seguidas', async () => {
    const arquivos = new SistemaDeArquivosFalso({})
    const cliente = new ClienteDeProvedorFalso('groq')
    for (let i = 1; i <= 6; i += 1) {
      cliente.responderCom({
        texto: '',
        chamadas: [
          { id: `f${i}`, nome: 'lerArquivo', argumentos: { caminho: `inexistente_${i}.ts` } },
        ],
      })
    }
    const barramento = new BarramentoDeEventosFalso()
    const loop = new LoopDoAgente({
      cliente,
      registroDeFerramentas: new RegistroDeFerramentas().registrar(
        new FerramentaLerArquivo({ sistemaDeArquivos: arquivos }),
      ),
      raizDoProjeto: '/projeto',
      barramentoDeEventos: barramento,
    })

    const resultado = await loop.executar('tente ler arquivos inexistentes')
    expect(resultado.respostaFinal).toContain('falhas seguidas')
    expect(resultado.passosExecutados).toBeLessThanOrEqual(6)
  })

  it('topico_62_sse_sem_index_em_tool_calls_preserva_extra_content', async () => {
    const servidor = Bun.serve({
      port: 0,
      fetch() {
        const sse = [
          'data: {"choices":[{"delta":{"tool_calls":[{"id":"c_gem","function":{"name":"eco","arguments":"{\\"texto\\":\\"ok\\"}"},"extra_content":{"google":{"thought_signature":"SIG_SSE"}}}]},"finish_reason":"tool_calls"}],"usage":{"prompt_tokens":null,"completion_tokens":12}}',
          'data: [DONE]',
          '',
        ].join('\n\n')
        return new Response(sse, { headers: { 'content-type': 'text/event-stream' } })
      },
    })
    try {
      const cliente = new ClienteOpenAiCompativel({
        id: 'google-ai-studio',
        urlBase: `http://127.0.0.1:${servidor.port}`,
        modelo: 'gemini-3.5-flash-lite',
        chaveDeApi: 'chave-teste',
      })
      const resposta = await cliente.conversar({
        mensagens: [{ papel: 'usuario', conteudo: 'chame eco' }],
        aoReceberTrecho: () => {},
      })
      expect(resposta.chamadas[0]?.nome).toBe('eco')
      expect(resposta.chamadas[0]?.metadadosDoProvedor).toEqual({
        google: { thought_signature: 'SIG_SSE' },
      })
    } finally {
      servidor.stop(true)
    }
  })

  it('topico_76_e_77_ambiente_sem_chaves_e_cancelamento_nao_envenena_pool', async () => {
    const seguro = construirAmbienteSeguro({
      ambiente: {
        PATH: '/usr/bin',
        GROQ_API_KEY: 'gsk_segredo',
        GITHUB_TOKEN: 'ghp_segredo',
      },
      variaveisBloqueadas: ['GROQ_API_KEY'],
    })
    expect(seguro.PATH).toBe('/usr/bin')
    expect(seguro.GROQ_API_KEY).toBeUndefined()
    expect(seguro.GITHUB_TOKEN).toBeUndefined()

    const repositorio = new RepositorioDeEstadoDosProvedoresFalso()
    const pool = new PoolDeProvedores({
      entradas: [
        {
          configuracao: criarConfig('groq', 1),
          cliente: new ClienteDeProvedorFalso('groq').falharCom(
            RequisicaoCancelada.peloUsuario('groq'),
          ),
        },
      ],
      repositorioDeEstado: repositorio,
      relogio: new RelogioFalso(),
    })

    await expect(
      pool.conversar({ mensagens: [{ papel: 'usuario', conteudo: 'cancelar' }] }),
    ).rejects.toThrow(RequisicaoCancelada)
    expect((await repositorio.obter('groq'))?.situacao ?? 'disponivel').toBe('disponivel')
  })
})
