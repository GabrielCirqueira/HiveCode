import { describe, expect, it } from 'bun:test'
import { ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
import { ClienteDoServidorHttp } from '@/infra/servidor/ClienteDoServidorHttp'

describe('ClienteDoServidorHttp (servidor falso)', () => {
  it('trata_pareamento_valido_token_expirado_426_e_rede_fora', async () => {
    const servidor = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      async fetch(req) {
        const url = new URL(req.url)
        if (url.pathname === '/api/v1/dispositivo/parear') {
          const corpo = (await req.json()) as { token?: string }
          if (corpo.token === 'HIVE-EXPI-RADO') {
            return Response.json(
              { success: false, error: 'Token expirado.', code: 'token_expirado' },
              { status: 401 },
            )
          }
          return Response.json(
            {
              success: true,
              data: {
                credencial: 'hvc_servidor_falso_1234567890',
                email: 'dev@hivecode.dev',
                dispositivo: { uuid: 'd-1', nome: 'PC' },
              },
            },
            { status: 201 },
          )
        }
        if (url.pathname === '/api/v1/dispositivo/eu') {
          return Response.json(
            { success: false, error: 'Atualize o CLI.', code: 'cli_desatualizado' },
            { status: 426 },
          )
        }
        return new Response('nao encontrado', { status: 404 })
      },
    })

    try {
      const cliente = new ClienteDoServidorHttp({ versaoDoCli: '0.2.3', timeoutMs: 2_000 })
      const baseUrl = `http://127.0.0.1:${servidor.port}`

      const ok = await cliente.parear(baseUrl, {
        token: 'HIVE-7K9M-2P4X',
        nome: 'PC',
        sistema: 'linux',
        versaoDoCli: '0.2.3',
      })
      expect(ok.credencial).toBe('hvc_servidor_falso_1234567890')

      await expect(
        cliente.parear(baseUrl, {
          token: 'HIVE-EXPI-RADO',
          nome: 'PC',
          sistema: 'linux',
          versaoDoCli: '0.2.3',
        }),
      ).rejects.toMatchObject({ codigoServidor: 'token_expirado' })

      await expect(
        cliente.consultarDispositivoAtual(baseUrl, 'hvc_servidor_falso_1234567890'),
      ).rejects.toMatchObject({ codigoServidor: 'cli_desatualizado', statusHttp: 426 })

      const clienteOffline = new ClienteDoServidorHttp({
        versaoDoCli: '0.2.3',
        buscarHttp: async () => {
          throw new Error('ECONNREFUSED')
        },
      })
      await expect(clienteOffline.consultarSaude('http://127.0.0.1:1')).rejects.toBeInstanceOf(
        ErroDeServidorWeb,
      )
    } finally {
      servidor.stop(true)
    }
  })
})
