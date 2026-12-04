import { describe, expect, it } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { executarDoctor } from '@executavel/comandos/executarDoctor'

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
})
