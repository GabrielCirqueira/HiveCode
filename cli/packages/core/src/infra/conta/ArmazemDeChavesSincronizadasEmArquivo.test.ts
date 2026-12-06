import { describe, expect, it } from 'bun:test'
import { chmodSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  extrairMapaDeChavesSincronizadas,
  mesclarProvedoresComSincronizacao,
} from '@/dominio/conta/ConfiguracaoSincronizada'
import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'
import { LeitorDeChavesDeAmbiente } from '@/infra/configuracao/ambiente/LeitorDeChavesDeAmbiente'
import {
  ArmazemDeChavesSincronizadasEmArquivo,
  obterCaminhoDeChavesSincronizadas,
} from '@/infra/conta/ArmazemDeChavesSincronizadasEmArquivo'

describe('ArmazemDeChavesSincronizadas e mesclagem', () => {
  it('grava_em_modo_0600_recusa_permissao_aberta_e_mescla_preservando_env_e_extras', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-sync-'))
    try {
      const armazem = new ArmazemDeChavesSincronizadasEmArquivo(pasta)
      armazem.salvar('local', {
        versao: 'abc123',
        etag: '"e1"',
        sincronizadoEmUtc: '2026-12-06T14:00:00.000Z',
        provedores: [
          {
            slug: 'groq',
            urlBase: 'https://api.groq.com/openai/v1',
            formato: 'openai',
            modelo: 'llama-3.3-70b-versatile',
            chave: 'gsk_web_secret_999',
            prioridade: 1,
            ligado: true,
            privacidade: 'nao_treina',
            suportaFerramentas: true,
          },
        ],
      })

      const caminho = obterCaminhoDeChavesSincronizadas('local', pasta)
      expect(statSync(caminho).mode & 0o777).toBe(0o600)
      const carregado = armazem.carregar('local')
      expect(carregado?.provedores[0]?.slug).toBe('groq')

      const locais: ConfiguracaoDeProvedor[] = [
        {
          id: 'groq',
          urlBase: 'https://api.groq.com/openai/v1',
          modelo: 'antigo',
          variavelDaChave: 'GROQ_API_KEY',
          prioridade: 2,
          tipoDeCota: 'dia',
          privacidade: 'nao_treina',
          ligado: true,
        },
        {
          id: 'ollama',
          urlBase: 'http://localhost:11434/v1',
          modelo: 'qwen2.5-coder',
          variavelDaChave: 'OLLAMA_API_KEY',
          prioridade: 3,
          tipoDeCota: 'dia',
          privacidade: 'nao_treina',
          ligado: true,
        },
      ]

      const mapa = extrairMapaDeChavesSincronizadas(carregado?.provedores ?? [], locais)
      const leitor = LeitorDeChavesDeAmbiente.carregar({
        diretorioDoProjeto: pasta,
        diretorioHome: pasta,
        ambienteDoProcesso: { GROQ_API_KEY: 'gsk_env_prevalece' },
        chavesSincronizadas: mapa,
      })

      expect(leitor.obterChave('GROQ_API_KEY')).toBe('gsk_env_prevalece')
      expect(leitor.listarSegredosConhecidos()).toContain('gsk_web_secret_999')

      const mesclados = mesclarProvedoresComSincronizacao(
        locais,
        carregado?.provedores ?? [],
        (v) => leitor.possuiChaveEmEnv(v),
      )
      expect(mesclados).toHaveLength(2)
      expect(mesclados[0]?.id).toBe('groq')
      expect(mesclados[0]?.modelo).toBe('llama-3.3-70b-versatile')
      expect(mesclados[0]?.origem).toBe('env')
      expect(mesclados[1]?.id).toBe('ollama')
      expect(mesclados[1]?.origem).toBe('arquivo')

      chmodSync(caminho, 0o644)
      expect(() => armazem.carregar('local')).toThrow('chmod 600')
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  })
})
