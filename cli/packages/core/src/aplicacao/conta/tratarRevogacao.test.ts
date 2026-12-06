import { describe, expect, it } from 'bun:test'
import {
  avaliarPrazoOffline,
  tratarRevogacaoDoDispositivo,
} from '@/aplicacao/conta/tratarRevogacao'
import { SincronizadorDeConfiguracao } from '@/aplicacao/sincronizacao/SincronizadorDeConfiguracao'
import { ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
import { ArmazemDeChavesSincronizadasFalso } from '@/suporte-de-testes/conta/ArmazemDeChavesSincronizadasFalso'
import { ArmazemDeCredenciaisFalso } from '@/suporte-de-testes/conta/ArmazemDeCredenciaisFalso'
import { ClienteDoServidorWebFalso } from '@/suporte-de-testes/conta/ClienteDoServidorWebFalso'

const RELOGIO_FIXO = {
  agora: () => new Date('2026-12-06T14:00:00.000Z'),
  agoraEmMilissegundos: () => Date.parse('2026-12-06T14:00:00.000Z'),
  agoraEmIsoUtc: () => '2026-12-06T14:00:00.000Z',
}

describe('tratarRevogacao e prazo offline', () => {
  it('apaga_credencial_e_chaves_em_revogacao_401_e_orienta_novo_login', async () => {
    const credenciais = new ArmazemDeCredenciaisFalso()
    const chaves = new ArmazemDeChavesSincronizadasFalso()
    credenciais.salvar({
      perfil: 'local',
      urlServidor: 'http://localhost:8010',
      credencial: 'hvc_revogar_1234567890',
      email: 'dev@hivecode.dev',
      dispositivoUuid: 'd1',
      nomeDispositivo: 'Notebook',
      vinculadoEmUtc: '2026-11-01T12:00:00.000Z',
    })
    chaves.salvar('local', {
      versao: 'v1',
      sincronizadoEmUtc: '2026-12-01T12:00:00.000Z',
      provedores: [
        {
          slug: 'groq',
          urlBase: 'https://api.groq.com/openai/v1',
          formato: 'openai',
          modelo: 'llama-3.3-70b-versatile',
          chave: 'gsk_para_apagar_no_401',
          prioridade: 1,
          ligado: true,
          privacidade: 'nao_treina',
          suportaFerramentas: true,
        },
      ],
    })

    const sincronizador = new SincronizadorDeConfiguracao(
      credenciais,
      chaves,
      new ClienteDoServidorWebFalso({
        baixarConfiguracao: async () => {
          throw new ErroDeServidorWeb('Dispositivo revogado.', 'dispositivo_revogado', 401)
        },
      }),
      RELOGIO_FIXO,
    )

    const resultado = await sincronizador.sincronizar('local')
    expect(resultado.situacao).toBe('revogado')
    expect(credenciais.carregar('local')).toBeUndefined()
    expect(chaves.carregar('local')).toBeUndefined()
    if (resultado.situacao === 'revogado') {
      expect(resultado.mensagem).toContain('hivecode login')
    }
  })

  it('permite_uso_offline_dentro_do_prazo_e_avisa_quando_expira', () => {
    const agora = Date.parse('2026-12-31T12:00:00.000Z')
    const dentro = avaliarPrazoOffline('2026-12-10T12:00:00.000Z', agora, 30)
    expect(dentro.dentroDoPrazo).toBe(true)
    expect(dentro.diasSemSincronizar).toBe(21)

    const expirado = avaliarPrazoOffline('2026-11-20T12:00:00.000Z', agora, 30)
    expect(expirado.dentroDoPrazo).toBe(false)
    expect(expirado.aviso).toContain('hivecode sincronizar')

    const credenciais = new ArmazemDeCredenciaisFalso()
    const chaves = new ArmazemDeChavesSincronizadasFalso()
    const aviso = tratarRevogacaoDoDispositivo(
      'producao',
      credenciais,
      chaves,
      'dispositivo_expirado',
    )
    expect(aviso.mensagem).toContain('90 dias')
  })
})
