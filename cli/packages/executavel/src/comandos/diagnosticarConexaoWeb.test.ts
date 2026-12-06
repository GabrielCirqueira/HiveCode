import { describe, expect, it } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { diagnosticarConexaoWeb } from '@executavel/comandos/diagnosticarConexaoWeb'
import {
  ArmazemDeChavesSincronizadasEmArquivo,
  ArmazemDeCredenciaisEmArquivo,
} from '@hivecode/core'

describe('diagnosticarConexaoWeb (doctor --web)', () => {
  it('valida_conexao_saudavel_sem_vazar_chaves_e_aponta_correcoes_em_falhas', async () => {
    const home = mkdtempSync(join(tmpdir(), 'hivecode-docweb-'))
    try {
      const armazemCred = new ArmazemDeCredenciaisEmArquivo(home)
      const armazemChaves = new ArmazemDeChavesSincronizadasEmArquivo(home)
      armazemCred.salvar({
        perfil: 'local',
        urlServidor: 'http://localhost:8010',
        credencial: 'hvc_credencial_secreta_123456',
        email: 'dev@hivecode.dev',
        dispositivoUuid: 'd1',
        nomeDispositivo: 'Notebook',
        vinculadoEmUtc: '2026-12-06T12:00:00.000Z',
      })
      armazemChaves.salvar('local', {
        versao: 'v1',
        sincronizadoEmUtc: '2026-12-06T12:00:00.000Z',
        provedores: [
          {
            slug: 'groq',
            urlBase: 'https://api.groq.com/openai/v1',
            formato: 'openai',
            modelo: 'llama-3.3-70b-versatile',
            chave: 'gsk_segredo_doctor_web_nunca_exibir',
            prioridade: 1,
            ligado: true,
            privacidade: 'nao_treina',
            suportaFerramentas: true,
          },
        ],
      })

      const ok = await diagnosticarConexaoWeb({
        perfil: 'local',
        diretorioHome: home,
        agoraEmMs: Date.parse('2026-12-06T12:00:10.000Z'),
        buscarHttp: (async (entrada: string | URL | Request) => {
          const url = String(entrada)
          if (url.endsWith('/api/v1/saude')) {
            return Response.json({
              success: true,
              data: {
                versao: '5.0.0',
                ambiente: 'dev',
                apiVersao: '1.0',
                versaoMinimaCli: '0.2.0',
                agoraUtc: '2026-12-06T12:00:00Z',
              },
            })
          }
          if (url.endsWith('/api/v1/dispositivo/eu')) {
            return Response.json({
              success: true,
              data: {
                dispositivo: {
                  uuid: 'd1',
                  nome: 'Notebook',
                  sistema: 'linux',
                  versaoDoCli: '0.2.3',
                },
                conta: { email: 'dev@hivecode.dev', nome: 'Gabriel' },
              },
            })
          }
          return Response.json({ data: [{ id: 'llama-3.3-70b-versatile' }] })
        }) as typeof fetch,
      })

      expect(ok.codigoDeSaida).toBe(0)
      expect(ok.saida).toContain('conexão web saudável')
      expect(ok.saida).not.toContain('gsk_segredo_doctor_web_nunca_exibir')
      expect(ok.saida).not.toContain('hvc_credencial_secreta_123456')

      const falha = await diagnosticarConexaoWeb({
        perfil: 'local',
        diretorioHome: home,
        agoraEmMs: Date.parse('2026-12-06T12:20:00.000Z'),
        buscarHttp: (async (entrada: string | URL | Request) => {
          const url = String(entrada)
          if (url.endsWith('/api/v1/saude')) {
            return Response.json({
              success: true,
              data: {
                versao: '5.0.0',
                ambiente: 'dev',
                apiVersao: '1.0',
                versaoMinimaCli: '9.0.0',
                agoraUtc: '2026-12-06T12:00:00Z',
              },
            })
          }
          if (url.endsWith('/api/v1/dispositivo/eu')) {
            return Response.json(
              { success: false, error: 'Revogado', code: 'dispositivo_revogado' },
              { status: 401 },
            )
          }
          return new Response('unauthorized', { status: 401 })
        }) as typeof fetch,
      })

      expect(falha.codigoDeSaida).toBe(1)
      expect(falha.saida).toContain('hivecode atualizar')
      expect(falha.saida).toContain('NTP')
      expect(falha.saida).toContain('hivecode login')
      expect(armazemCred.carregar('local')).toBeUndefined()
      expect(armazemChaves.carregar('local')).toBeUndefined()
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })
})
