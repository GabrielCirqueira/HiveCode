import { describe, expect, it } from 'bun:test'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { executarDoctor } from '@executavel/comandos/executarDoctor'
import {
  aplicarCapacidadesNaConfiguracao,
  carregarCapacidadesDeArquivo,
  FonteDeConfiguracaoEmArquivo,
  obterCaminhoPadraoDeCapacidades,
} from '@hivecode/core'

function criarSimuladorDeDoctor(chaveSecreta: string): typeof fetch {
  const responderChatGroq = (corpo: { stream?: boolean; messages?: Array<{ role: string }> }) => {
    if (corpo.stream) {
      return new Response(
        'data: {"choices":[{"delta":{"content":"ok"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n',
        { headers: { 'Content-Type': 'text/event-stream' } },
      )
    }
    const temTool = corpo.messages?.some((m) => m.role === 'tool')
    if (temTool) {
      return Response.json({ choices: [{ message: { content: 'eco concluído' } }] })
    }
    return Response.json({
      choices: [
        {
          message: {
            content: '',
            tool_calls: [
              {
                id: 'c1',
                type: 'function',
                function: { name: 'eco', arguments: '{"texto":"ok"}' },
              },
            ],
          },
        },
      ],
    })
  }
  return (async (input: string | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.endsWith('/models')) {
      return url.includes('groq')
        ? Response.json({ data: [{ id: 'modelo-ok' }] })
        : Response.json({ data: [{ id: 'gemini-3.5-flash-lite' }, { id: 'gemini-3-flash' }] })
    }
    if (url.includes('gemini')) {
      return new Response(`400 falha com ${chaveSecreta} missing thought_signature`, {
        status: 400,
      })
    }
    const corpo = JSON.parse(String(init?.body ?? '{}')) as {
      stream?: boolean
      messages?: Array<{ role: string }>
    }
    return responderChatGroq(corpo)
  }) as unknown as typeof fetch
}

describe('executarDoctor', () => {
  it('aponta_falta_de_chave_e_conexao_recusada_com_orientacao', async () => {
    const base = mkdtempSync(join(tmpdir(), 'hivecode-doctor-'))
    const projeto = join(base, 'projeto')
    const home = join(base, 'home')
    mkdirSync(projeto, { recursive: true })
    mkdirSync(home, { recursive: true })
    writeFileSync(
      join(projeto, 'providers.json'),
      JSON.stringify({
        provedores: [
          {
            id: 'groq',
            urlBase: 'https://api.groq.com/openai/v1',
            modelo: 'llama',
            variavelDaChave: 'GROQ_API_KEY',
            prioridade: 1,
            tipoDeCota: 'dia',
            privacidade: 'nao_treina',
            ligado: true,
          },
          {
            id: 'cerebras',
            urlBase: 'https://api.cerebras.ai/v1',
            modelo: 'llama',
            variavelDaChave: 'CEREBRAS_API_KEY',
            prioridade: 2,
            tipoDeCota: 'minuto',
            privacidade: 'nao_treina',
            ligado: true,
          },
        ],
      }),
      'utf8',
    )
    writeFileSync(join(projeto, '.env'), 'CEREBRAS_API_KEY=chave-falsa\n', 'utf8')

    try {
      const offline = await executarDoctor({
        diretorioDoProjeto: projeto,
        diretorioHome: home,
        offline: true,
      })
      expect(offline.codigoDeSaida).toBe(0)
      expect(offline.saida).toContain('[sem chave] groq')
      expect(offline.saida).toContain('chave configurada (offline)')

      const buscarHttp = (async () =>
        new Response('nope', { status: 401 })) as unknown as typeof fetch
      const online = await executarDoctor({
        diretorioDoProjeto: projeto,
        diretorioHome: home,
        buscarHttp,
      })
      expect(online.codigoDeSaida).toBe(1)
      expect(online.saida).toContain('chave recusada')
      expect(online.saida).toContain('nenhum provedor utilizável')
      expect(online.saida).toMatch(/Diagnóstico em \d+ms/)
    } finally {
      rmSync(base, { recursive: true, force: true })
    }
  })

  it('testa_ferramentas_salva_capacidades_sugere_modelos_e_nunca_vaza_chave', async () => {
    const base = mkdtempSync(join(tmpdir(), 'hivecode-doctor-adv-'))
    const projeto = join(base, 'projeto')
    const home = join(base, 'home')
    mkdirSync(projeto, { recursive: true })
    mkdirSync(home, { recursive: true })
    const caminhoProviders = join(projeto, 'providers.json')
    const chaveSecreta = 'gsk_CHAVE_ULTRA_SECRETA_TESTE_999'
    const conteudoInicial = JSON.stringify({
      provedores: [
        {
          id: 'groq',
          urlBase: 'https://api.groq.local/v1',
          modelo: 'modelo-ok',
          variavelDaChave: 'GROQ_KEY',
          prioridade: 1,
          tipoDeCota: 'dia',
          privacidade: 'nao_treina',
          ligado: true,
        },
        {
          id: 'gemini',
          urlBase: 'https://api.gemini.local/v1',
          modelo: 'gemini-antigo',
          variavelDaChave: 'GEMINI_KEY',
          prioridade: 2,
          tipoDeCota: 'dia',
          privacidade: 'nao_treina',
          ligado: true,
        },
      ],
    })
    writeFileSync(caminhoProviders, conteudoInicial, 'utf8')
    writeFileSync(
      join(projeto, '.env'),
      `GROQ_KEY=${chaveSecreta}\nGEMINI_KEY=${chaveSecreta}\n`,
      'utf8',
    )

    const buscarHttp = criarSimuladorDeDoctor(chaveSecreta)

    try {
      const resultado = await executarDoctor({
        diretorioDoProjeto: projeto,
        diretorioHome: home,
        ferramentas: true,
        atualizar: true,
        buscarHttp,
      })

      expect(resultado.codigoDeSaida).toBe(1)
      expect(resultado.saida).toContain('Aviso de cota:')
      expect(resultado.saida).toContain('Sugestões de modelo:')
      expect(resultado.saida).toContain('gemini-3.5-flash-lite')
      expect(resultado.saida).not.toContain(chaveSecreta)
      expect(readFileSync(caminhoProviders, 'utf8')).toBe(conteudoInicial)

      const capacidades = carregarCapacidadesDeArquivo(obterCaminhoPadraoDeCapacidades(home))
      expect(capacidades.provedores.groq?.suportaFerramentas).toBe(true)
      expect(capacidades.provedores.groq?.suportaStreaming).toBe(true)
      expect(capacidades.provedores.gemini?.suportaFerramentas).toBe(false)

      const configBase = await new FonteDeConfiguracaoEmArquivo(caminhoProviders).carregar()
      const configSobreposta = aplicarCapacidadesNaConfiguracao(configBase, capacidades)
      expect(configSobreposta.provedores.find((p) => p.id === 'gemini')?.suportaFerramentas).toBe(
        false,
      )

      const aplicado = await executarDoctor({
        diretorioDoProjeto: projeto,
        diretorioHome: home,
        atualizar: true,
        aplicar: true,
        provedorFiltro: 'gemini',
        buscarHttp,
      })
      expect(aplicado.saida).toContain('backup em')
      expect(existsSync(`${caminhoProviders}.bak`)).toBe(true)
      const atualizado = JSON.parse(readFileSync(caminhoProviders, 'utf8')) as {
        provedores: Array<{ id: string; modelo: string }>
      }
      expect(atualizado.provedores.find((p) => p.id === 'gemini')?.modelo).toBe('gemini-3-flash')
    } finally {
      rmSync(base, { recursive: true, force: true })
    }
  })
})
