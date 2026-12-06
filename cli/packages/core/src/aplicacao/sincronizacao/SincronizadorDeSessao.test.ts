import { describe, expect, test } from 'bun:test'
import { SincronizadorDeSessao } from '@/aplicacao/sincronizacao/SincronizadorDeSessao'
import { ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
import { criarRegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'
import type {
  ClienteDeIngestaoDeSessao,
  PedidoDeLoteDeSessao,
} from '@/portas/sincronizacao/ClienteDeIngestaoDeSessao'
import type { RepositorioDeOffset } from '@/portas/sincronizacao/RepositorioDeOffset'
import { RepositorioDeJournalFalso } from '@/suporte-de-testes/sessao/RepositorioDeJournalFalso'

class OffsetFalso implements RepositorioDeOffset {
  valor = -1
  ler(): number {
    return this.valor
  }
  gravar(_id: string, sequencia: number): void {
    this.valor = sequencia
  }
}

function registro(sequencia: number, texto: string) {
  return criarRegistroDeSessao(
    { sequencia, instante: '2026-12-06T00:00:00Z' },
    'mensagem_do_usuario',
    {
      texto,
    },
  )
}

function montar(opcoes?: { readonly falha?: Error; readonly ligada?: boolean }) {
  const journal = new RepositorioDeJournalFalso()
  const offsets = new OffsetFalso()
  const enviados: PedidoDeLoteDeSessao[] = []
  let metadados = 0
  let agora = 0
  const cliente: ClienteDeIngestaoDeSessao = {
    async enviarLote(pedido) {
      if (opcoes?.falha) {
        throw opcoes.falha
      }
      enviados.push(pedido)
      const ultima = pedido.registros.at(-1)?.sequencia ?? offsets.valor
      return { aceitos: pedido.registros.length, ultimaSequencia: ultima }
    },
    async atualizarMetadados() {
      metadados += 1
      return { uuid: 'sessao-remota' }
    },
  }
  const sincronizador = new SincronizadorDeSessao({
    journal,
    offsets,
    cliente,
    obterCredencial: () => ({ urlServidor: 'http://local', credencial: 'hvc_x' }),
    sincronizacaoLigada: () => opcoes?.ligada !== false,
    agora: () => agora,
  })
  return {
    journal,
    offsets,
    enviados,
    sincronizador,
    avancar: (ms: number) => {
      agora += ms
    },
    metadados: () => metadados,
  }
}

describe('SincronizadorDeSessao', () => {
  test('redige_antes_de_enviar_e_grava_o_offset', async () => {
    const ctx = montar()
    await ctx.journal.acrescentar('s1', registro(0, 'oi'))
    await ctx.journal.acrescentar('s1', registro(1, 'chave sk-abcdefghijklmnopqrstuvwxyz'))
    await ctx.sincronizador.tentar('s1')
    expect(ctx.enviados).toHaveLength(1)
    expect(JSON.stringify(ctx.enviados[0]?.registros)).not.toContain(
      'sk-abcdefghijklmnopqrstuvwxyz',
    )
    expect(ctx.offsets.valor).toBe(1)
    expect(ctx.sincronizador.estadoAtual()).toBe('em_dia')
  })

  test('retoma_depois_da_queda_sem_duplicar', async () => {
    const ctx = montar({ falha: ErroDeServidorWeb.redeIndisponivel('http://local') })
    await ctx.journal.acrescentar('s1', registro(1, 'um'))
    await ctx.sincronizador.tentar('s1')
    expect(ctx.sincronizador.estadoAtual()).toBe('offline')
    ctx.avancar(2_000)
    const seguido = montar()
    seguido.offsets.valor = ctx.offsets.valor
    await seguido.journal.acrescentar('s1', registro(1, 'um'))
    await seguido.journal.acrescentar('s1', registro(2, 'dois'))
    seguido.offsets.valor = -1
    await seguido.sincronizador.tentar('s1')
    expect(seguido.enviados[0]?.registros.map((item) => item.sequencia)).toEqual([1, 2])
    await seguido.sincronizador.tentar('s1')
    expect(seguido.enviados).toHaveLength(1)
  })

  test('nao_envia_sessao_privada_nem_quando_desligada', async () => {
    const ctx = montar()
    await ctx.journal.acrescentar('s1', registro(1, 'segredo'))
    ctx.sincronizador.marcarPrivada('s1')
    await ctx.sincronizador.tentar('s1')
    await ctx.sincronizador.encerrar('s1')
    expect(ctx.enviados).toHaveLength(0)
    expect(ctx.metadados()).toBe(0)
  })

  test('quota_e_401_nao_interrompem_e_marcam_offline', async () => {
    const quota = montar({
      falha: new ErroDeServidorWeb(
        'A quota de 500 MB desta conta foi atingida.',
        'erro_servidor',
        409,
      ),
    })
    await quota.journal.acrescentar('s1', registro(1, 'a'))
    await quota.sincronizador.tentar('s1')
    expect(quota.sincronizador.estadoAtual()).toBe('offline')
    const revogado = montar({
      falha: new ErroDeServidorWeb('revogado', 'dispositivo_revogado', 401),
    })
    await revogado.journal.acrescentar('s1', registro(1, 'a'))
    await revogado.sincronizador.tentar('s1')
    expect(revogado.sincronizador.estadoAtual()).toBe('offline')
  })
})
