import { describe, expect, it } from 'bun:test'
import {
  type DependenciasDoEnvioDeRelatorio,
  enviarRelatorioDeSessao,
  type PedidoDeRelatorio,
} from '@/aplicacao/relatorio/EnviarRelatorioDeSessao'
import { ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
import { criarRegistroDeSessao, type RegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'
import type {
  ClienteDeIngestaoDeSessao,
  PedidoDeLoteDeSessao,
  PedidoDeMetadadosDeSessao,
} from '@/portas/sincronizacao/ClienteDeIngestaoDeSessao'
import { RepositorioDeJournalFalso } from '@/suporte-de-testes/sessao/RepositorioDeJournalFalso'

function clienteFalso(falha?: Error): {
  cliente: ClienteDeIngestaoDeSessao
  lotes: PedidoDeLoteDeSessao[]
  metadados: PedidoDeMetadadosDeSessao[]
} {
  const lotes: PedidoDeLoteDeSessao[] = []
  const metadados: PedidoDeMetadadosDeSessao[] = []
  return {
    lotes,
    metadados,
    cliente: {
      async enviarLote(pedido) {
        if (falha) {
          throw falha
        }
        lotes.push(pedido)
        return { aceitos: pedido.registros.length, ultimaSequencia: 0 }
      },
      async atualizarMetadados(pedido) {
        if (falha) {
          throw falha
        }
        metadados.push(pedido)
        return { uuid: 'rel-1' }
      },
    },
  }
}

async function montar(falha?: Error, credencial = true) {
  const journal = new RepositorioDeJournalFalso()
  await journal.acrescentar(
    's1',
    criarRegistroDeSessao(
      { sequencia: 0, instante: '2026-01-01T00:00:00.000Z' },
      'comando_executado',
      { comando: 'echo', saida: 'sk-abcdefghijklmnopqrstuvwxyz', codigoDeSaida: 0, duracaoMs: 1 },
    ),
  )
  const falso = clienteFalso(falha)
  const pendentes: PedidoDeRelatorio[] = []
  const deps: DependenciasDoEnvioDeRelatorio = {
    journal,
    cliente: falso.cliente,
    obterCredencial: () =>
      credencial
        ? { urlServidor: 'http://local', credencial: 'hvc_x', email: 'a@b.co' }
        : undefined,
    confirmar: async () => true,
    guardarPendente: async (pedido) => {
      pendentes.push(pedido)
    },
    agora: () => '2026-01-01T00:00:01.000Z',
  }
  return { journal, falso, pendentes, deps }
}

describe('enviarRelatorioDeSessao', () => {
  it('redige, envia com origem de relatório e devolve o link', async () => {
    const { falso, deps, journal } = await montar()
    const resultado = await enviarRelatorioDeSessao(
      { idDaSessao: 's1', nota: 'quebrou', semConteudo: false },
      deps,
    )
    expect(resultado.situacao).toBe('enviado')
    expect(resultado.link).toBe('http://local/app/relatorios/rel-1')
    expect(resultado.resumo).toContain('Segredos ocultados: 1')
    expect(resultado.resumo).toContain('a@b.co')
    expect(falso.metadados[0]?.origem).toBe('relatorio')
    const enviado = falso.lotes[0]?.registros[0] as RegistroDeSessao
    expect(JSON.stringify(enviado)).toContain('[REDIGIDO:chave]')
    expect(journal.gravados.at(-1)?.registro.tipo).toBe('relatorio_enviado')
  })

  it('sem rede guarda o relatório pendente', async () => {
    const { deps, pendentes, falso } = await montar(
      ErroDeServidorWeb.redeIndisponivel('http://local'),
    )
    const resultado = await enviarRelatorioDeSessao({ idDaSessao: 's1', semConteudo: false }, deps)
    expect(resultado.situacao).toBe('pendente')
    expect(pendentes).toHaveLength(1)
    expect(falso.lotes).toHaveLength(0)
  })

  it('sem vínculo pede hivecode login', async () => {
    const { deps } = await montar(undefined, false)
    const resultado = await enviarRelatorioDeSessao({ idDaSessao: 's1', semConteudo: false }, deps)
    expect(resultado.situacao).toBe('sem_vinculo')
    expect(resultado.resumo).toContain('hivecode login')
  })

  it('sem conteúdo zera a saída do comando', async () => {
    const { falso, deps } = await montar()
    await enviarRelatorioDeSessao({ idDaSessao: 's1', semConteudo: true, jaConfirmado: true }, deps)
    expect(JSON.stringify(falso.lotes[0]?.registros[0])).toContain('"saida":""')
  })

  it('cancelado não envia', async () => {
    const { deps, falso } = await montar()
    const resultado = await enviarRelatorioDeSessao(
      { idDaSessao: 's1', semConteudo: false },
      { ...deps, confirmar: async () => false },
    )
    expect(resultado.situacao).toBe('cancelado')
    expect(falso.lotes).toHaveLength(0)
  })
})
