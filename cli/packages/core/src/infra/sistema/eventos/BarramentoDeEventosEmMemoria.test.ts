import { describe, expect, it } from 'bun:test'
import type { EventoDoAgente } from '@/dominio/eventos/EventoDoAgente'
import { tratarEventoDoAgente } from '@/dominio/eventos/tratarEventoDoAgente'
import { BarramentoDeEventosEmMemoria } from '@/infra/sistema/eventos/BarramentoDeEventosEmMemoria'
import { ResolvedorDeChavesFalso } from '@/suporte-de-testes/provedores/ResolvedorDeChavesFalso'

describe('BarramentoDeEventosEmMemoria e tratarEventoDoAgente', () => {
  it('consome_exaustivamente_todos_os_tipos_de_evento_e_redige_segredos', () => {
    const barramento = new BarramentoDeEventosEmMemoria({
      resolvedorDeChaves: new ResolvedorDeChavesFalso({ K: 'segredo-evento-8888' }),
    })
    const formatados: string[] = []
    const cancelar = barramento.inscrever((evento) => {
      formatados.push(
        tratarEventoDoAgente(evento, {
          TextoRecebido: (e) => `texto:${e.trecho}`,
          RespostaReiniciada: () => 'reinicio',
          ProvedorEmUso: (e) => `uso:${e.provedorId}:${e.modelo}`,
          FerramentaIniciada: (e) => `inicio:${e.nome}`,
          FerramentaConcluida: (e) => `fim:${e.nome}:${e.sucesso}`,
          ProvedorTrocado: (e) => `troca:${e.de}->${e.para}`,
          AprovacaoSolicitada: (e) => `aprovar:${e.acao}:${e.detalhe}`,
          ArquivoAlterado: (e) => `arquivo:${e.caminho}:${e.conteudoNovo}`,
          ErroOcorrido: (e) => `erro:${e.mensagem}`,
        }),
      )
    })

    const eventos: readonly EventoDoAgente[] = [
      { tipo: 'TextoRecebido', trecho: 'com segredo-evento-8888' },
      { tipo: 'FerramentaIniciada', nome: 'lerArquivo' },
      { tipo: 'FerramentaConcluida', nome: 'lerArquivo', sucesso: true },
      {
        tipo: 'ProvedorTrocado',
        de: 'groq',
        para: 'cerebras',
        modeloDe: 'llama',
        modeloPara: 'llama',
        motivo: 'limite',
      },
      { tipo: 'AprovacaoSolicitada', acao: 'executarComando', detalhe: 'echo segredo-evento-8888' },
      {
        tipo: 'ArquivoAlterado',
        caminho: 'src/a.ts',
        conteudoAnterior: 'const a = 1',
        conteudoNovo: 'const a = "segredo-evento-8888"',
        criado: false,
      },
      { tipo: 'ErroOcorrido', mensagem: 'falhou com segredo-evento-8888' },
    ]
    for (const evento of eventos) {
      barramento.emitir(evento)
    }

    expect(formatados).toEqual([
      'texto:com [REDIGIDO]',
      'inicio:lerArquivo',
      'fim:lerArquivo:true',
      'troca:groq->cerebras',
      'aprovar:executarComando:echo [REDIGIDO]',
      'arquivo:src/a.ts:const a = "[REDIGIDO]"',
      'erro:falhou com [REDIGIDO]',
    ])

    cancelar()
    expect(barramento.quantidadeDeOuvintes()).toBe(0)
    barramento.emitir({ tipo: 'TextoRecebido', trecho: 'nao recebido' })
    expect(formatados).toHaveLength(7)
  })

  it('isola_falha_de_um_ouvinte_sem_impedir_os_demais', () => {
    const erros: unknown[] = []
    const barramento = new BarramentoDeEventosEmMemoria({
      aoFalharOuvinte: (erro) => erros.push(erro),
    })
    const recebidos: string[] = []

    barramento.inscrever(() => {
      throw new Error('falha na UI')
    })
    barramento.inscrever((evento) => {
      if (evento.tipo === 'TextoRecebido') {
        recebidos.push(evento.trecho)
      }
    })

    barramento.emitir({ tipo: 'TextoRecebido', trecho: 'ok' })

    expect(erros).toHaveLength(1)
    expect(recebidos).toEqual(['ok'])
  })
})
