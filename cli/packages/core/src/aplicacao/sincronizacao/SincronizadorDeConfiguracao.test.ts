import { describe, expect, it } from 'bun:test'
import { SincronizadorDeConfiguracao } from '@/aplicacao/sincronizacao/SincronizadorDeConfiguracao'
import type {
  ProvedorSincronizadoDaWeb,
  ResultadoDeConfiguracaoWeb,
} from '@/dominio/conta/CredencialDeDispositivo'
import { ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
import { ArmazemDeChavesSincronizadasFalso } from '@/suporte-de-testes/conta/ArmazemDeChavesSincronizadasFalso'
import { ArmazemDeCredenciaisFalso } from '@/suporte-de-testes/conta/ArmazemDeCredenciaisFalso'
import { ClienteDoServidorWebFalso } from '@/suporte-de-testes/conta/ClienteDoServidorWebFalso'

const RELOGIO_FIXO = {
  agora: () => new Date('2026-12-06T14:00:00.000Z'),
  agoraEmMilissegundos: () => Date.parse('2026-12-06T14:00:00.000Z'),
  agoraEmIsoUtc: () => '2026-12-06T14:00:00.000Z',
}

const PROVEDOR_GROQ: ProvedorSincronizadoDaWeb = {
  slug: 'groq',
  urlBase: 'https://api.groq.com/openai/v1',
  formato: 'openai',
  modelo: 'llama-3.3-70b-versatile',
  chave: 'gsk_segredo_nao_pode_vazar',
  prioridade: 1,
  ligado: true,
  privacidade: 'nao_treina',
  suportaFerramentas: true,
  contexto: 131072,
}

function criarArmazensComCredencial() {
  const credenciais = new ArmazemDeCredenciaisFalso()
  credenciais.salvar({
    perfil: 'local',
    urlServidor: 'http://localhost:8010',
    credencial: 'hvc_teste1234567890',
    email: 'dev@hivecode.dev',
    dispositivoUuid: 'disp-1',
    nomeDispositivo: 'Notebook',
    vinculadoEmUtc: '2026-12-06T12:00:00.000Z',
  })
  const chaves = new ArmazemDeChavesSincronizadasFalso()
  return { credenciais, chaves }
}

describe('SincronizadorDeConfiguracao', () => {
  it('sincroniza_salva_etag_trata_304_e_remove_chaves_excluidas_na_web', async () => {
    const { credenciais, chaves } = criarArmazensComCredencial()
    let respostaAtual: ResultadoDeConfiguracaoWeb = {
      tipo: 'atualizada',
      versao: 'v1',
      etag: '"etag-v1"',
      provedores: [PROVEDOR_GROQ],
    }
    let ultimoEtagEnviado: string | undefined
    const cliente = new ClienteDoServidorWebFalso({
      baixarConfiguracao: async (_url, _cred, etag) => {
        ultimoEtagEnviado = etag
        return respostaAtual
      },
    })
    const sincronizador = new SincronizadorDeConfiguracao(
      credenciais,
      chaves,
      cliente,
      RELOGIO_FIXO,
    )

    const r1 = await sincronizador.sincronizar('local')
    expect(r1.situacao).toBe('atualizada')
    expect(chaves.carregar('local')?.provedores).toHaveLength(1)

    respostaAtual = { tipo: 'sem_mudanca', etag: '"etag-v1"' }
    const r2 = await sincronizador.sincronizar('local')
    expect(r2.situacao).toBe('sem_mudanca')
    expect(ultimoEtagEnviado).toBe('"etag-v1"')
    expect(chaves.carregar('local')?.provedores).toHaveLength(1)

    respostaAtual = { tipo: 'atualizada', versao: 'v2', etag: '"etag-v2"', provedores: [] }
    const r3 = await sincronizador.sincronizar('local')
    expect(r3.situacao).toBe('atualizada')
    expect(chaves.carregar('local')?.provedores).toHaveLength(0)
  })

  it('mantem_cache_quando_rede_cai_e_sinaliza_revogacao_em_401', async () => {
    const { credenciais, chaves } = criarArmazensComCredencial()
    chaves.salvar('local', {
      versao: 'v1',
      etag: '"etag-v1"',
      sincronizadoEmUtc: '2026-12-06T13:00:00.000Z',
      provedores: [PROVEDOR_GROQ],
    })

    const sincOffline = new SincronizadorDeConfiguracao(
      credenciais,
      chaves,
      new ClienteDoServidorWebFalso({
        baixarConfiguracao: async () => {
          throw ErroDeServidorWeb.redeIndisponivel('http://localhost:8010')
        },
      }),
      RELOGIO_FIXO,
    )
    const offline = await sincOffline.sincronizar('local')
    expect(offline.situacao).toBe('offline')
    if (offline.situacao === 'offline') {
      expect(offline.configuracaoAnterior?.provedores).toHaveLength(1)
    }

    const sincRevogado = new SincronizadorDeConfiguracao(
      credenciais,
      chaves,
      new ClienteDoServidorWebFalso({
        baixarConfiguracao: async () => {
          throw new ErroDeServidorWeb('Dispositivo revogado.', 'dispositivo_revogado', 401)
        },
      }),
      RELOGIO_FIXO,
    )
    const revogado = await sincRevogado.sincronizar('local')
    expect(revogado.situacao).toBe('revogado')
  })
})
