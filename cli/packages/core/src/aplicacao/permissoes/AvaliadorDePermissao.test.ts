import { describe, expect, it } from 'bun:test'
import { AvaliadorDePermissao } from '@/aplicacao/permissoes/AvaliadorDePermissao'
import { SolicitadorDeAprovacaoFalso } from '@/suporte-de-testes/agente/SolicitadorDeAprovacaoFalso'
import { BarramentoDeEventosFalso } from '@/suporte-de-testes/observabilidade/BarramentoDeEventosFalso'

describe('AvaliadorDePermissao', () => {
  it('aplica_precedencia_da_regra_mais_especifica_para_caminhos_e_comandos', () => {
    const avaliador = new AvaliadorDePermissao({
      regras: [
        { ferramenta: '*', tipoDeAlvo: 'caminho', padrao: 'src/**', acao: 'permitir' },
        {
          ferramenta: 'escreverArquivo',
          tipoDeAlvo: 'caminho',
          padrao: 'src/seguro/chave.ts',
          acao: 'negar',
        },
        { ferramenta: 'executarComando', tipoDeAlvo: 'comando', padrao: 'bun *', acao: 'permitir' },
        {
          ferramenta: 'executarComando',
          tipoDeAlvo: 'comando',
          padrao: 'bun publish*',
          acao: 'negar',
        },
      ],
    })

    expect(
      avaliador.avaliarRegra({
        ferramenta: 'escreverArquivo',
        tipoDeAlvo: 'caminho',
        alvo: 'src/app.ts',
        detalhe: 'src/app.ts',
      }),
    ).toBe('permitir')
    expect(
      avaliador.avaliarRegra({
        ferramenta: 'escreverArquivo',
        tipoDeAlvo: 'caminho',
        alvo: 'src/seguro/chave.ts',
        detalhe: 'src/seguro/chave.ts',
      }),
    ).toBe('negar')
    expect(
      avaliador.avaliarRegra({
        ferramenta: 'executarComando',
        tipoDeAlvo: 'comando',
        alvo: 'bun test',
        detalhe: 'bun test',
      }),
    ).toBe('permitir')
    expect(
      avaliador.avaliarRegra({
        ferramenta: 'executarComando',
        tipoDeAlvo: 'comando',
        alvo: 'bun publish --access public',
        detalhe: 'bun publish',
      }),
    ).toBe('negar')
  })

  it('pergunta_ao_usuario_quando_nao_ha_regra_e_lembra_permitir_sempre_na_sessao', async () => {
    const barramento = new BarramentoDeEventosFalso()
    const solicitador = new SolicitadorDeAprovacaoFalso('negar')
      .decidirCom('permitir_uma_vez')
      .decidirCom('permitir_sempre')
    const avaliador = new AvaliadorDePermissao({
      solicitador,
      barramentoDeEventos: barramento,
    })

    const consultaLeitura = {
      ferramenta: 'lerArquivo',
      tipoDeAlvo: 'caminho' as const,
      alvo: 'src/a.ts',
      detalhe: 'src/a.ts',
    }
    expect(await avaliador.verificar(consultaLeitura)).toEqual({ permitido: true })
    expect(solicitador.pedidosRecebidos).toHaveLength(0)

    const consultaEscrita = {
      ferramenta: 'escreverArquivo',
      tipoDeAlvo: 'caminho' as const,
      alvo: 'src/novo.ts',
      detalhe: 'src/novo.ts',
    }
    expect(await avaliador.verificar(consultaEscrita)).toEqual({ permitido: true })
    expect(await avaliador.verificar(consultaEscrita)).toEqual({ permitido: true })
    expect(await avaliador.verificar(consultaEscrita)).toEqual({ permitido: true })
    expect(solicitador.pedidosRecebidos).toHaveLength(2)
    expect(barramento.eventosEmitidos.filter((e) => e.tipo === 'AprovacaoSolicitada')).toHaveLength(
      2,
    )

    const negado = await avaliador.verificar({
      ferramenta: 'executarComando',
      tipoDeAlvo: 'comando',
      alvo: 'rm -rf tmp',
      detalhe: 'rm -rf tmp',
    })
    expect(negado.permitido).toBe(false)
  })

  it('modo_automatico_aprova_perguntar_mas_nunca_ignora_regra_negar', async () => {
    const avaliador = new AvaliadorDePermissao({
      modoAutomatico: true,
      regras: [
        { ferramenta: 'executarComando', tipoDeAlvo: 'comando', padrao: 'rm -rf *', acao: 'negar' },
      ],
    })

    expect(
      await avaliador.verificar({
        ferramenta: 'escreverArquivo',
        tipoDeAlvo: 'caminho',
        alvo: 'src/qualquer.ts',
        detalhe: 'src/qualquer.ts',
      }),
    ).toEqual({ permitido: true })

    const bloqueado = await avaliador.verificar({
      ferramenta: 'executarComando',
      tipoDeAlvo: 'comando',
      alvo: 'rm -rf /',
      detalhe: 'rm -rf /',
    })
    expect(bloqueado.permitido).toBe(false)
  })
})
