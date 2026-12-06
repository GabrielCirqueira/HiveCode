import { describe, expect, it } from 'bun:test'
import { z } from 'zod'
import { LoopDoAgente } from '@/aplicacao/agente/LoopDoAgente'
import { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
import { CompactadorDeHistorico } from '@/aplicacao/contexto/CompactadorDeHistorico'
import { AvaliadorDePermissao } from '@/aplicacao/permissoes/AvaliadorDePermissao'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import { LimiteDePassosExcedido } from '@/dominio/erros/LimiteDePassosExcedido'
import type { Ferramenta } from '@/portas/agente/Ferramenta'
import { SolicitadorDeAprovacaoFalso } from '@/suporte-de-testes/agente/SolicitadorDeAprovacaoFalso'
import { BarramentoDeEventosFalso } from '@/suporte-de-testes/observabilidade/BarramentoDeEventosFalso'
import { ClienteDeProvedorFalso } from '@/suporte-de-testes/provedores/ClienteDeProvedorFalso'
import { ResolvedorDeChavesFalso } from '@/suporte-de-testes/provedores/ResolvedorDeChavesFalso'
import { SistemaDeArquivosFalso } from '@/suporte-de-testes/sistema/SistemaDeArquivosFalso'

function criarFerramentaEco(): Ferramenta<{ caminho: string }> {
  return {
    nome: 'lerArquivo',
    descricao: 'Lê arquivo de teste.',
    esquema: z.object({ caminho: z.string().min(1) }),
    async executar(argumentos) {
      if (argumentos.caminho.includes('..')) {
        throw ArquivoForaDoProjeto.noCaminho(argumentos.caminho)
      }
      if (argumentos.caminho === 'ausente.ts') {
        return { tipo: 'falha_esperada', motivo: 'Arquivo não existe.' }
      }
      return { tipo: 'sucesso', saida: `conteudo:${argumentos.caminho}` }
    },
  }
}

describe('LoopDoAgente', () => {
  it('termina_quando_resposta_nao_tem_chamadas_de_ferramenta', async () => {
    const cliente = new ClienteDeProvedorFalso('teste').responderCom({
      texto: 'Pronto, tudo certo.',
      chamadas: [],
    })
    const loop = new LoopDoAgente({
      cliente,
      registroDeFerramentas: new RegistroDeFerramentas(),
      raizDoProjeto: '/projeto',
      promptDeSistema: 'Você é o Hivecode.',
    })

    const resultado = await loop.executar('olá')

    expect(resultado.respostaFinal).toBe('Pronto, tudo certo.')
    expect(resultado.passosExecutados).toBe(1)
    expect(resultado.historico.map((m) => m.papel)).toEqual(['sistema', 'usuario', 'assistente'])
  })

  it('executa_ferramenta_emite_eventos_e_envia_resultado_ao_modelo', async () => {
    const cliente = new ClienteDeProvedorFalso('teste')
      .responderCom({
        texto: 'Vou ler o arquivo.',
        chamadas: [{ id: 'c1', nome: 'lerArquivo', argumentos: { caminho: 'src/a.ts' } }],
      })
      .responderCom({
        texto: 'Li o arquivo com sucesso.',
        chamadas: [],
      })
    const barramento = new BarramentoDeEventosFalso()
    const registro = new RegistroDeFerramentas().registrar(criarFerramentaEco())
    const loop = new LoopDoAgente({
      cliente,
      registroDeFerramentas: registro,
      raizDoProjeto: '/projeto',
      barramentoDeEventos: barramento,
    })

    const resultado = await loop.executar('leia src/a.ts')

    expect(resultado.respostaFinal).toBe('Li o arquivo com sucesso.')
    expect(resultado.passosExecutados).toBe(2)
    expect(barramento.eventosEmitidos).toContainEqual(
      expect.objectContaining({
        tipo: 'FerramentaIniciada',
        nome: 'lerArquivo',
        alvo: 'src/a.ts',
        tokensDaChamada: expect.any(Number),
      }),
    )
    expect(barramento.eventosEmitidos).toContainEqual({
      tipo: 'FerramentaConcluida',
      nome: 'lerArquivo',
      sucesso: true,
      alvo: 'src/a.ts',
    })
    expect(cliente.pedidosRecebidos[1]?.mensagens.at(-1)).toEqual({
      papel: 'ferramenta',
      chamadaId: 'c1',
      conteudo: 'conteudo:src/a.ts',
    })
  })

  it('devolve_argumento_invalido_falha_esperada_permissao_negada_e_fora_da_raiz_ao_modelo', async () => {
    const ferramentaEscrita: Ferramenta<{ caminho: string }> = {
      nome: 'escreverArquivo',
      descricao: 'Escreve arquivo.',
      esquema: z.object({ caminho: z.string().min(1) }),
      async executar() {
        return { tipo: 'sucesso', saida: 'escrito' }
      },
    }
    const cliente = new ClienteDeProvedorFalso('teste')
      .responderCom({
        texto: '',
        chamadas: [
          { id: 'c1', nome: 'lerArquivo', argumentos: { caminho: '' } },
          { id: 'c2', nome: 'lerArquivo', argumentos: { caminho: 'ausente.ts' } },
          { id: 'c3', nome: 'lerArquivo', argumentos: { caminho: '../segredo.ts' } },
          { id: 'c4', nome: 'escreverArquivo', argumentos: { caminho: 'a.ts' } },
          { id: 'c5', nome: 'desconhecida', argumentos: {} },
        ],
      })
      .responderCom({
        texto: 'Entendi os erros.',
        chamadas: [],
      })

    const registro = new RegistroDeFerramentas()
      .registrar(criarFerramentaEco())
      .registrar(ferramentaEscrita)
    const avaliador = new AvaliadorDePermissao({
      solicitador: new SolicitadorDeAprovacaoFalso('negar'),
    })
    const loop = new LoopDoAgente({
      cliente,
      registroDeFerramentas: registro,
      raizDoProjeto: '/projeto',
      avaliadorDePermissao: avaliador,
      resolvedorDeChaves: new ResolvedorDeChavesFalso({ K: 'segredo-oculto-1234' }),
    })

    const resultado = await loop.executar('use segredo-oculto-1234')

    expect(resultado.respostaFinal).toBe('Entendi os erros.')
    expect(cliente.pedidosRecebidos[0]?.mensagens[0]?.conteudo).toBe('use [REDIGIDO]')
    const mensagensFerramenta = resultado.historico.filter((m) => m.papel === 'ferramenta')
    expect(mensagensFerramenta).toHaveLength(5)
    expect(mensagensFerramenta[0]?.conteudo).toContain('Argumentos inválidos')
    expect(mensagensFerramenta[1]?.conteudo).toContain('Arquivo não existe')
    expect(mensagensFerramenta[2]?.conteudo).toContain('fora da raiz do projeto')
    expect(mensagensFerramenta[3]?.conteudo).toContain('negada pelo usuário')
    expect(mensagensFerramenta[4]?.conteudo).toContain('não existe')
  })

  it('respeita_o_teto_de_passos_e_lanca_limite_de_passos_excedido', async () => {
    const cliente = new ClienteDeProvedorFalso('teste')
      .responderCom({
        texto: '',
        chamadas: [{ id: 'c1', nome: 'lerArquivo', argumentos: { caminho: 'a.ts' } }],
      })
      .responderCom({
        texto: '',
        chamadas: [{ id: 'c2', nome: 'lerArquivo', argumentos: { caminho: 'b.ts' } }],
      })
    const registro = new RegistroDeFerramentas().registrar(criarFerramentaEco())
    const loop = new LoopDoAgente({
      cliente,
      registroDeFerramentas: registro,
      raizDoProjeto: '/projeto',
      limiteDePassos: 2,
    })

    await expect(loop.executar('loop infinito')).rejects.toBeInstanceOf(LimiteDePassosExcedido)
  })

  it('expande_arquivos_referenciados_e_compacta_historico_antes_de_enviar', async () => {
    const cliente = new ClienteDeProvedorFalso('teste').responderCom({
      texto: 'Analisado.',
      chamadas: [],
    })
    const fs = new SistemaDeArquivosFalso({ 'src/soma.ts': 'export const soma = (a: number) => a' })
    const loop = new LoopDoAgente({
      cliente,
      registroDeFerramentas: new RegistroDeFerramentas(),
      raizDoProjeto: '/projeto',
      promptDeSistema: 'Sistema.',
      sistemaDeArquivos: fs,
      compactadorDeHistorico: new CompactadorDeHistorico({
        limiteDeContextoEmTokens: 120,
        proporcaoAlvo: 0.75,
        mensagensRecentesProtegidas: 1,
      }),
    })

    const resultado = await loop.executar('Explique @src/soma.ts', {
      historicoAnterior: [
        { papel: 'usuario', conteudo: 'a'.repeat(1_000) },
        { papel: 'assistente', conteudo: 'b'.repeat(1_000) },
      ],
    })

    expect(resultado.respostaFinal).toBe('Analisado.')
    const enviadas = cliente.pedidosRecebidos[0]?.mensagens ?? []
    expect(enviadas[0]?.papel).toBe('sistema')
    expect(enviadas.at(-1)?.conteudo).toContain('<arquivo caminho="src/soma.ts">')
    expect(enviadas.length).toBeLessThan(4)
  })
})
