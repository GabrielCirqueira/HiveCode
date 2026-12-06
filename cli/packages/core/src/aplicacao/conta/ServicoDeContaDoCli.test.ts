import { describe, expect, it } from 'bun:test'
import { ServicoDeContaDoCli } from '@/aplicacao/conta/ServicoDeContaDoCli'
import { ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
import { ArmazemDeCredenciaisFalso } from '@/suporte-de-testes/conta/ArmazemDeCredenciaisFalso'
import { ClienteDoServidorWebFalso } from '@/suporte-de-testes/conta/ClienteDoServidorWebFalso'

const RELOGIO_FIXO = {
  agora: () => new Date('2026-12-06T12:00:00.000Z'),
  agoraEmMilissegundos: () => Date.parse('2026-12-06T12:00:00.000Z'),
  agoraEmIsoUtc: () => '2026-12-06T12:00:00.000Z',
}

describe('ServicoDeContaDoCli', () => {
  it('vincula_valida_token_recusa_http_remoto_e_consulta_status', async () => {
    const armazem = new ArmazemDeCredenciaisFalso()
    const cliente = new ClienteDoServidorWebFalso()
    const servico = new ServicoDeContaDoCli(armazem, cliente, RELOGIO_FIXO)

    await expect(
      servico.vincular({
        perfil: 'producao',
        urlServidor: 'http://servidor-remoto.com',
        token: 'HIVE-7K9M-2P4X',
        nomeDispositivo: 'Notebook',
        sistema: 'linux',
        versaoDoCli: '0.2.3',
      }),
    ).rejects.toThrow('HTTPS')

    await expect(
      servico.vincular({
        perfil: 'local',
        urlServidor: 'http://localhost:8010',
        token: 'invalido',
        nomeDispositivo: 'Notebook',
        sistema: 'linux',
        versaoDoCli: '0.2.3',
      }),
    ).rejects.toThrow('HIVE-XXXX-XXXX')

    const credencial = await servico.vincular({
      perfil: 'local',
      urlServidor: 'http://localhost:8010',
      token: 'hive-7k9m-2p4x',
      nomeDispositivo: 'Notebook',
      sistema: 'linux',
      versaoDoCli: '0.2.3',
    })
    expect(credencial.email).toBe('dev@hivecode.dev')
    expect(armazem.carregar('local')?.credencial).toStartWith('hvc_')

    const status = await servico.consultarStatus('local')
    expect(status.vinculado).toBe(true)
    expect(status.online).toBe(true)

    const saida = await servico.desvincular('local')
    expect(saida.avisouServidor).toBe(true)
    expect(armazem.carregar('local')).toBeUndefined()
  })

  it('sinaliza_revogacao_e_modo_offline_no_status', async () => {
    const armazem = new ArmazemDeCredenciaisFalso()
    armazem.salvar({
      perfil: 'local',
      urlServidor: 'http://localhost:8010',
      credencial: 'hvc_teste_1234567890123456',
      email: 'dev@hivecode.dev',
      dispositivoUuid: 'u1',
      nomeDispositivo: 'PC',
      vinculadoEmUtc: '2026-12-06T12:00:00.000Z',
    })

    const revogado = new ServicoDeContaDoCli(
      armazem,
      new ClienteDoServidorWebFalso({
        consultarDispositivoAtual: async () => {
          throw new ErroDeServidorWeb('Dispositivo revogado.', 'dispositivo_revogado', 401)
        },
      }),
      RELOGIO_FIXO,
    )
    const stRevogado = await revogado.consultarStatus('local')
    expect(stRevogado.revogado).toBe(true)
    expect(stRevogado.vinculado).toBe(false)

    const offline = new ServicoDeContaDoCli(
      armazem,
      new ClienteDoServidorWebFalso({
        consultarDispositivoAtual: async () => {
          throw ErroDeServidorWeb.redeIndisponivel('http://localhost:8010')
        },
      }),
      RELOGIO_FIXO,
    )
    const stOffline = await offline.consultarStatus('local')
    expect(stOffline.vinculado).toBe(true)
    expect(stOffline.online).toBe(false)
  })
})
