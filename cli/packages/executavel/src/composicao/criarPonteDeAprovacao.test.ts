import { describe, expect, it } from 'bun:test'
import { criarPonteDeAprovacao } from '@executavel/composicao/criarPonteDeAprovacao'

describe('criarPonteDeAprovacao', () => {
  it('espera_decisao_da_ui_e_nega_sem_ouvintes', async () => {
    const semOuvinte = criarPonteDeAprovacao()
    await expect(
      semOuvinte.solicitar({ acao: 'escrever', alvo: 'a.ts', detalhe: 'criar' }),
    ).resolves.toBe('negar')

    const ponte = criarPonteDeAprovacao()
    let pedidoRecebido = ''
    ponte.conectar({
      aoPedir: (pedido) => {
        pedidoRecebido = pedido.acao
        ponte.decidir('permitir_sempre')
      },
    })
    await expect(
      ponte.solicitar({ acao: 'executar', alvo: 'ls', detalhe: 'ls -la' }),
    ).resolves.toBe('permitir_sempre')
    expect(pedidoRecebido).toBe('executar')
  })
})
