import { describe, expect, it } from 'bun:test'
import type { PedidoDeConversa } from '../../dominio/conversa/Conversa'
import { ChaveDeProvedorInvalida } from '../../dominio/erros/ChaveDeProvedorInvalida'
import { ErroDeComunicacaoComProvedor } from '../../dominio/erros/ErroDeComunicacaoComProvedor'
import { LimiteDoProvedorAtingido } from '../../dominio/erros/LimiteDoProvedorAtingido'
import { NenhumProvedorDisponivel } from '../../dominio/erros/NenhumProvedorDisponivel'
import type { ConfiguracaoDeProvedor } from '../../dominio/provedores/Configuracao'
import { BarramentoDeEventosFalso } from '../../suporte-de-testes/observabilidade/BarramentoDeEventosFalso'
import { ClienteDeProvedorFalso } from '../../suporte-de-testes/provedores/ClienteDeProvedorFalso'
import { RegistradorDeUsoFalso } from '../../suporte-de-testes/provedores/RegistradorDeUsoFalso'
import { RepositorioDeEstadoDosProvedoresFalso } from '../../suporte-de-testes/provedores/RepositorioDeEstadoDosProvedoresFalso'
import { RelogioFalso } from '../../suporte-de-testes/sistema/RelogioFalso'
import { PoolDeProvedores } from './PoolDeProvedores'

const PEDIDO_SIMPLES: PedidoDeConversa = {
  mensagens: [{ papel: 'usuario', conteudo: 'olá' }],
}

function criarConfig(
  id: string,
  prioridade: number,
  sobrescrita: Partial<ConfiguracaoDeProvedor> = {},
): ConfiguracaoDeProvedor {
  return {
    id,
    urlBase: `https://api.${id}.local/v1`,
    modelo: `modelo-${id}`,
    variavelDaChave: `${id.toUpperCase()}_KEY`,
    prioridade,
    tipoDeCota: 'dia',
    privacidade: 'nao_treina',
    ligado: true,
    ...sobrescrita,
  }
}

describe('PoolDeProvedores', () => {
  it('escolhe_provedor_ligado_de_menor_prioridade_e_ignora_desligados', async () => {
    const desligado = new ClienteDeProvedorFalso('desligado').responderCom({
      texto: 'nao deveria rodar',
      chamadas: [],
    })
    const secundario = new ClienteDeProvedorFalso('secundario').responderCom({
      texto: 'secundario',
      chamadas: [],
    })
    const primario = new ClienteDeProvedorFalso('primario').responderCom({
      texto: 'primario',
      chamadas: [],
    })

    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('secundario', 2), cliente: secundario },
        { configuracao: criarConfig('desligado', 1, { ligado: false }), cliente: desligado },
        { configuracao: criarConfig('primario', 1), cliente: primario },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio: new RelogioFalso(),
    })

    const resposta = await pool.conversar(PEDIDO_SIMPLES)

    expect(resposta.texto).toBe('primario')
    expect(desligado.pedidosRecebidos).toHaveLength(0)
    expect(secundario.pedidosRecebidos).toHaveLength(0)
    expect(primario.pedidosRecebidos).toHaveLength(1)
  })

  it('troca_para_o_proximo_provedor_quando_recebe_limite_e_respeita_reset_em_utc', async () => {
    const relogio = new RelogioFalso(Date.UTC(2026, 0, 1, 12, 0, 0))
    const repositorio = new RepositorioDeEstadoDosProvedoresFalso()
    const barramento = new BarramentoDeEventosFalso()
    const resetUtc = '2026-01-01T12:05:00.000Z'

    const clienteA = new ClienteDeProvedorFalso('groq')
      .falharCom(LimiteDoProvedorAtingido.paraProvedor('groq', resetUtc))
      .responderCom({ texto: 'groq voltou', chamadas: [] })
    const clienteB = new ClienteDeProvedorFalso('cerebras')
      .responderCom({ texto: 'cerebras 1', chamadas: [] })
      .responderCom({ texto: 'cerebras 2', chamadas: [] })

    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('groq', 1), cliente: clienteA },
        { configuracao: criarConfig('cerebras', 2), cliente: clienteB },
      ],
      repositorioDeEstado: repositorio,
      relogio,
      barramentoDeEventos: barramento,
    })

    const primeira = await pool.conversar(PEDIDO_SIMPLES)
    expect(primeira.texto).toBe('cerebras 1')
    expect(barramento.eventosEmitidos).toContainEqual({
      tipo: 'ProvedorTrocado',
      de: 'groq',
      para: 'cerebras',
    })
    expect(await repositorio.obter('groq')).toMatchObject({
      situacao: 'em_espera',
      resetEmUtc: resetUtc,
    })

    relogio.avancarMilissegundos(120_000)
    const segunda = await pool.conversar(PEDIDO_SIMPLES)
    expect(segunda.texto).toBe('cerebras 2')
    expect(clienteA.pedidosRecebidos).toHaveLength(1)

    relogio.avancarMilissegundos(180_000)
    const terceira = await pool.conversar(PEDIDO_SIMPLES)
    expect(terceira.texto).toBe('groq voltou')
    expect(clienteA.pedidosRecebidos).toHaveLength(2)
    expect(await repositorio.obter('groq')).toEqual({ situacao: 'disponivel' })
  })

  it('marca_chave_invalida_como_inoperante_emite_erro_e_nao_tenta_novamente', async () => {
    const repositorio = new RepositorioDeEstadoDosProvedoresFalso()
    const barramento = new BarramentoDeEventosFalso()
    const clienteInvalido = new ClienteDeProvedorFalso('groq').falharCom(
      ChaveDeProvedorInvalida.paraProvedor('groq'),
    )
    const clienteValido = new ClienteDeProvedorFalso('openrouter')
      .responderCom({ texto: 'ok 1', chamadas: [] })
      .responderCom({ texto: 'ok 2', chamadas: [] })

    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('groq', 1), cliente: clienteInvalido },
        { configuracao: criarConfig('openrouter', 2), cliente: clienteValido },
      ],
      repositorioDeEstado: repositorio,
      relogio: new RelogioFalso(),
      barramentoDeEventos: barramento,
    })

    expect((await pool.conversar(PEDIDO_SIMPLES)).texto).toBe('ok 1')
    expect(await repositorio.obter('groq')).toMatchObject({ situacao: 'inoperante' })
    expect(barramento.eventosEmitidos.some((evento) => evento.tipo === 'ErroOcorrido')).toBe(true)

    expect((await pool.conversar(PEDIDO_SIMPLES)).texto).toBe('ok 2')
    expect(clienteInvalido.pedidosRecebidos).toHaveLength(1)
  })

  it('marca_credito_unico_como_esgotado_quando_atinge_limite', async () => {
    const repositorio = new RepositorioDeEstadoDosProvedoresFalso()
    const clienteCredito = new ClienteDeProvedorFalso('unico').falharCom(
      LimiteDoProvedorAtingido.paraProvedor('unico'),
    )
    const clienteReserva = new ClienteDeProvedorFalso('reserva').responderCom({
      texto: 'reserva',
      chamadas: [],
    })

    const pool = new PoolDeProvedores({
      entradas: [
        {
          configuracao: criarConfig('unico', 1, { tipoDeCota: 'credito_unico' }),
          cliente: clienteCredito,
        },
        { configuracao: criarConfig('reserva', 2), cliente: clienteReserva },
      ],
      repositorioDeEstado: repositorio,
      relogio: new RelogioFalso(),
    })

    expect((await pool.conversar(PEDIDO_SIMPLES)).texto).toBe('reserva')
    expect(await repositorio.obter('unico')).toMatchObject({ situacao: 'esgotado' })
  })

  it('informa_o_proximo_reset_mais_cedo_quando_todos_provedores_estao_indisponiveis', async () => {
    const relogio = new RelogioFalso(Date.UTC(2026, 0, 1, 12, 0, 0))
    const clienteA = new ClienteDeProvedorFalso('groq').falharCom(
      LimiteDoProvedorAtingido.paraProvedor('groq', '2026-01-01T12:10:00.000Z'),
    )
    const clienteB = new ClienteDeProvedorFalso('cerebras').falharCom(
      LimiteDoProvedorAtingido.paraProvedor('cerebras', '2026-01-01T12:03:00.000Z'),
    )

    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('groq', 1), cliente: clienteA },
        { configuracao: criarConfig('cerebras', 2), cliente: clienteB },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio,
    })

    let erroCapturado: unknown
    try {
      await pool.conversar(PEDIDO_SIMPLES)
    } catch (erro) {
      erroCapturado = erro
    }

    expect(erroCapturado).toBeInstanceOf(NenhumProvedorDisponivel)
    expect((erroCapturado as NenhumProvedorDisponivel).proximoResetEmUtc).toBe(
      '2026-01-01T12:03:00.000Z',
    )
  })

  it('respeita_o_teto_de_tentativas_por_pedido', async () => {
    const clienteA = new ClienteDeProvedorFalso('a').falharCom(
      LimiteDoProvedorAtingido.paraProvedor('a', '2026-01-01T12:05:00.000Z'),
    )
    const clienteB = new ClienteDeProvedorFalso('b').falharCom(
      ErroDeComunicacaoComProvedor.falhaDeRede('b', 'sem conexão'),
    )
    const clienteC = new ClienteDeProvedorFalso('c').responderCom({
      texto: 'nao deve ser tentado',
      chamadas: [],
    })

    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('a', 1), cliente: clienteA },
        { configuracao: criarConfig('b', 2), cliente: clienteB },
        { configuracao: criarConfig('c', 3), cliente: clienteC },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio: new RelogioFalso(Date.UTC(2026, 0, 1, 12, 0, 0)),
      limiteDeTentativas: 2,
    })

    await expect(pool.conversar(PEDIDO_SIMPLES)).rejects.toBeInstanceOf(NenhumProvedorDisponivel)
    expect(clienteA.pedidosRecebidos).toHaveLength(1)
    expect(clienteB.pedidosRecebidos).toHaveLength(1)
    expect(clienteC.pedidosRecebidos).toHaveLength(0)
  })

  it('propaga_erro_nao_temporario_sem_fazer_fallback_e_nao_cai_se_registrador_falhar', async () => {
    const registradorQueFalha = new RegistradorDeUsoFalso()
    registradorQueFalha.falharAoRegistrar(new Error('sqlite travado'))

    const clienteOk = new ClienteDeProvedorFalso('ok').responderCom({
      texto: 'sucesso',
      chamadas: [],
      uso: { entrada: 10, saida: 5 },
    })

    const poolOk = new PoolDeProvedores({
      entradas: [{ configuracao: criarConfig('ok', 1), cliente: clienteOk }],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio: new RelogioFalso(),
      registradorDeUso: registradorQueFalha,
    })

    expect((await poolOk.conversar(PEDIDO_SIMPLES)).texto).toBe('sucesso')

    const cliente400 = new ClienteDeProvedorFalso('ruim').falharCom(
      ErroDeComunicacaoComProvedor.respostaHttp('ruim', 400, 'modelo inexistente'),
    )
    const clienteReserva = new ClienteDeProvedorFalso('reserva').responderCom({
      texto: 'nao chamado',
      chamadas: [],
    })

    const poolErro = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('ruim', 1), cliente: cliente400 },
        { configuracao: criarConfig('reserva', 2), cliente: clienteReserva },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio: new RelogioFalso(),
    })

    await expect(poolErro.conversar(PEDIDO_SIMPLES)).rejects.toBeInstanceOf(
      ErroDeComunicacaoComProvedor,
    )
    expect(clienteReserva.pedidosRecebidos).toHaveLength(0)
  })

  it('lista_estados_atuais_e_registra_uso_corretamente', async () => {
    const relogio = new RelogioFalso(Date.UTC(2026, 0, 1, 12, 0, 0))
    const registrador = new RegistradorDeUsoFalso()
    const clienteA = new ClienteDeProvedorFalso('groq').falharCom(
      LimiteDoProvedorAtingido.paraProvedor('groq'),
    )
    const clienteB = new ClienteDeProvedorFalso('cerebras').responderCom({
      texto: 'resposta',
      chamadas: [],
      uso: { entrada: 40, saida: 15 },
    })

    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('groq', 1), cliente: clienteA },
        { configuracao: criarConfig('cerebras', 2), cliente: clienteB },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio,
      registradorDeUso: registrador,
    })

    await pool.conversar(PEDIDO_SIMPLES)

    const estados = await pool.listarEstados()
    expect(estados[0]?.estado.situacao).toBe('em_espera')
    expect(estados[1]?.estado.situacao).toBe('disponivel')
    expect(registrador.registros).toEqual([
      {
        provedorId: 'groq',
        modelo: 'modelo-groq',
        resultado: 'limite',
        ocorridoEmUtc: '2026-01-01T12:00:00.000Z',
        resetEmUtc: '2026-01-01T12:01:00.000Z',
      },
      {
        provedorId: 'cerebras',
        modelo: 'modelo-cerebras',
        resultado: 'ok',
        tokensDeEntrada: 40,
        tokensDeSaida: 15,
        ocorridoEmUtc: '2026-01-01T12:00:00.000Z',
      },
    ])
  })
})
