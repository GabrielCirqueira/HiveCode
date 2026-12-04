import { describe, expect, it } from 'bun:test'
import { FerramentaExecutarComando } from '@/infra/ferramentas/comando/FerramentaExecutarComando'
import { ResolvedorDeChavesFalso } from '@/suporte-de-testes/provedores/ResolvedorDeChavesFalso'
import { ExecutorDeComandosFalso } from '@/suporte-de-testes/sistema/ExecutorDeComandosFalso'

describe('FerramentaExecutarComando', () => {
  it('executa_no_diretorio_da_raiz_redige_segredos_e_informa_truncamento', async () => {
    const executor = new ExecutorDeComandosFalso().responderCom({
      codigoDeSaida: 0,
      saidaPadrao: 'token=segredo-comando-7777',
      saidaDeErro: 'aviso com segredo-comando-7777',
      foiTruncado: true,
      expirouTempoLimite: false,
    })
    const ferramenta = new FerramentaExecutarComando({
      executorDeComandos: executor,
      resolvedorDeChaves: new ResolvedorDeChavesFalso({ K: 'segredo-comando-7777' }),
      tempoLimitePadraoMs: 10_000,
      limiteDeSaidaEmBytes: 2_048,
    })

    const resultado = await ferramenta.executar(
      { comando: 'bun test' },
      { raizDoProjeto: '/meu/projeto' },
    )

    expect(executor.comandosExecutados).toEqual([
      {
        comando: 'bun test',
        diretorioDeTrabalho: '/meu/projeto',
        tempoLimiteMs: 10_000,
        limiteDeSaidaEmBytes: 2_048,
      },
    ])
    expect(resultado.tipo).toBe('sucesso')
    if (resultado.tipo === 'sucesso') {
      expect(resultado.saida).toContain('Código de saída: 0')
      expect(resultado.saida).not.toContain('segredo-comando-7777')
      expect(resultado.saida).toContain('[REDIGIDO]')
      expect(resultado.saida).toContain('[SAÍDA TRUNCADA')
    }
  })

  it('retorna_falha_esperada_em_timeout_e_interrupcao_pelo_usuario', async () => {
    const executorTimeout = new ExecutorDeComandosFalso().responderCom({
      codigoDeSaida: 143,
      saidaPadrao: 'parcial',
      saidaDeErro: '',
      foiTruncado: false,
      expirouTempoLimite: true,
    })
    const ferramentaTimeout = new FerramentaExecutarComando({
      executorDeComandos: executorTimeout,
    })

    const resTimeout = await ferramentaTimeout.executar(
      { comando: 'sleep 10', tempoLimiteMs: 500 },
      { raizDoProjeto: '/projeto' },
    )
    expect(resTimeout.tipo).toBe('falha_esperada')
    if (resTimeout.tipo === 'falha_esperada') {
      expect(resTimeout.motivo).toContain('500ms')
    }

    const controlador = new AbortController()
    controlador.abort()
    const ferramentaAbort = new FerramentaExecutarComando({
      executorDeComandos: new ExecutorDeComandosFalso(),
    })
    const resAbort = await ferramentaAbort.executar(
      { comando: 'sleep 10' },
      { raizDoProjeto: '/projeto', sinalDeCancelamento: controlador.signal },
    )
    expect(resAbort).toEqual({
      tipo: 'falha_esperada',
      motivo: 'Execução do comando interrompida pelo usuário.',
    })
  })
})
