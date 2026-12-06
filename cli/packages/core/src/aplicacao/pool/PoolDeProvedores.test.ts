import { describe, expect, it } from 'bun:test'
import { escolherProvedorInicial } from '@/aplicacao/pool/ordenarEntradasParaPedido'
import { PoolDeProvedores } from '@/aplicacao/pool/PoolDeProvedores'
import type { PedidoDeConversa } from '@/dominio/conversa/Conversa'
import { ChaveDeProvedorInvalida } from '@/dominio/erros/ChaveDeProvedorInvalida'
import { ErroDeComunicacaoComProvedor } from '@/dominio/erros/ErroDeComunicacaoComProvedor'
import { LimiteDoProvedorAtingido } from '@/dominio/erros/LimiteDoProvedorAtingido'
import { NenhumProvedorDisponivel } from '@/dominio/erros/NenhumProvedorDisponivel'
import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'
import { BarramentoDeEventosFalso } from '@/suporte-de-testes/observabilidade/BarramentoDeEventosFalso'
import { ClienteDeProvedorFalso } from '@/suporte-de-testes/provedores/ClienteDeProvedorFalso'
import { RegistradorDeUsoFalso } from '@/suporte-de-testes/provedores/RegistradorDeUsoFalso'
import { RepositorioDeEstadoDosProvedoresFalso } from '@/suporte-de-testes/provedores/RepositorioDeEstadoDosProvedoresFalso'
import { RelogioFalso } from '@/suporte-de-testes/sistema/RelogioFalso'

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
      modeloDe: 'modelo-groq',
      modeloPara: 'modelo-cerebras',
      motivo: 'limite',
      voltaEmSegundos: 300,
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

    const clienteInvalido = new ClienteDeProvedorFalso('ruim').falharCom(
      ErroDeComunicacaoComProvedor.respostaInvalida('ruim', 'json quebrado'),
    )
    const clienteReserva = new ClienteDeProvedorFalso('reserva').responderCom({
      texto: 'nao chamado',
      chamadas: [],
    })

    const poolErro = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('ruim', 1), cliente: clienteInvalido },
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
        statusHttp: 429,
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

  it.each([
    {
      caso: '400_formato_incompativel',
      status: 400,
      detalhe: 'formato de ferramenta incompatível',
      situacaoEsperada: 'em_espera',
      emiteErro: false,
    },
    {
      caso: '422_entidade_impropria',
      status: 422,
      detalhe: 'campo tools inválido',
      situacaoEsperada: 'em_espera',
      emiteErro: false,
    },
    {
      caso: '404_modelo_removido',
      status: 404,
      detalhe: 'not found',
      situacaoEsperada: 'inoperante',
      emiteErro: true,
    },
    {
      caso: '413_payload_grande',
      status: 413,
      detalhe: 'request entity too large',
      situacaoEsperada: 'disponivel',
      emiteErro: false,
    },
    {
      caso: '400_contexto_excedido',
      status: 400,
      detalhe: 'maximum context length exceeded',
      situacaoEsperada: 'disponivel',
      emiteErro: false,
    },
  ])(
    'faz_fallback_em_status_http_$caso',
    async ({ status, detalhe, situacaoEsperada, emiteErro }) => {
      const repositorio = new RepositorioDeEstadoDosProvedoresFalso()
      const barramento = new BarramentoDeEventosFalso()
      const registrador = new RegistradorDeUsoFalso()
      const primario = new ClienteDeProvedorFalso('google-ai-studio').falharCom(
        ErroDeComunicacaoComProvedor.respostaHttp('google-ai-studio', status, detalhe),
      )
      const secundario = new ClienteDeProvedorFalso('groq').responderCom({
        texto: 'resposta do groq',
        chamadas: [],
      })

      const pool = new PoolDeProvedores({
        entradas: [
          { configuracao: criarConfig('google-ai-studio', 1), cliente: primario },
          { configuracao: criarConfig('groq', 2), cliente: secundario },
        ],
        repositorioDeEstado: repositorio,
        relogio: new RelogioFalso(Date.UTC(2026, 0, 1, 12, 0, 0)),
        barramentoDeEventos: barramento,
        registradorDeUso: registrador,
      })

      const resposta = await pool.conversar(PEDIDO_SIMPLES)
      expect(resposta.texto).toBe('resposta do groq')
      const estado = await repositorio.obter('google-ai-studio')
      expect(estado.situacao).toBe(situacaoEsperada)
      if (status === 404 && estado.situacao === 'inoperante') {
        expect(estado.motivo).toBe('modelo não encontrado: modelo-google-ai-studio')
      }
      expect(barramento.eventosEmitidos.some((e) => e.tipo === 'ErroOcorrido')).toBe(emiteErro)
      expect(registrador.registros[0]?.statusHttp).toBe(status)
    },
  )

  it('agrega_falhas_de_cada_provedor_quando_todos_falham', async () => {
    const relogio = new RelogioFalso(Date.UTC(2026, 0, 1, 12, 0, 0))
    const groq = new ClienteDeProvedorFalso('groq').falharCom(
      LimiteDoProvedorAtingido.paraProvedor('groq', '2026-01-01T12:00:40.000Z'),
    )
    const google = new ClienteDeProvedorFalso('google-ai-studio').falharCom(
      ErroDeComunicacaoComProvedor.respostaHttp(
        'google-ai-studio',
        400,
        'formato de ferramenta incompatível',
      ),
    )

    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('groq', 1), cliente: groq },
        { configuracao: criarConfig('google-ai-studio', 2), cliente: google },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio,
    })

    let capturado: unknown
    try {
      await pool.conversar(PEDIDO_SIMPLES)
    } catch (erro) {
      capturado = erro
    }

    expect(capturado).toBeInstanceOf(NenhumProvedorDisponivel)
    const erro = capturado as NenhumProvedorDisponivel
    expect(erro.falhas).toHaveLength(2)
    expect(erro.message).toContain('groq:')
    expect(erro.message).toContain('google-ai-studio: HTTP 400 formato de ferramenta incompatível')
  })

  it('para_como_erro_unico_quando_provedores_devolvem_mesmo_400_equivalente', async () => {
    const a = new ClienteDeProvedorFalso('a').falharCom(
      ErroDeComunicacaoComProvedor.respostaHttp('a', 400, 'invalid JSON payload'),
    )
    const b = new ClienteDeProvedorFalso('b').falharCom(
      ErroDeComunicacaoComProvedor.respostaHttp('b', 400, 'invalid   json payload'),
    )
    const c = new ClienteDeProvedorFalso('c').responderCom({
      texto: 'nao deve rodar',
      chamadas: [],
    })

    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('a', 1), cliente: a },
        { configuracao: criarConfig('b', 2), cliente: b },
        { configuracao: criarConfig('c', 3), cliente: c },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio: new RelogioFalso(),
    })

    await expect(pool.conversar(PEDIDO_SIMPLES)).rejects.toBeInstanceOf(
      ErroDeComunicacaoComProvedor,
    )
    expect(c.pedidosRecebidos).toHaveLength(0)
  })

  it('emite_RespostaReiniciada_antes_de_trocar_apos_falha_no_meio_do_streaming', async () => {
    const barramento = new BarramentoDeEventosFalso()
    const a = new ClienteDeProvedorFalso('a').falharCom(
      ErroDeComunicacaoComProvedor.fluxoInterrompido('a', 'conexão encerrada'),
      ['Parte ', 'interrompida'],
    )
    const b = new ClienteDeProvedorFalso('b').responderCom({
      texto: 'Resposta completa',
      chamadas: [],
    })

    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('a', 1), cliente: a },
        { configuracao: criarConfig('b', 2), cliente: b },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio: new RelogioFalso(),
      barramentoDeEventos: barramento,
    })

    const resposta = await pool.conversar({
      ...PEDIDO_SIMPLES,
      aoReceberTrecho: (trecho) => barramento.emitir({ tipo: 'TextoRecebido', trecho }),
    })

    expect(resposta.texto).toBe('Resposta completa')
    const tipos = barramento.eventosEmitidos.map((e) => e.tipo)
    const indiceReinicio = tipos.indexOf('RespostaReiniciada')
    const indiceTroca = tipos.indexOf('ProvedorTrocado')
    expect(indiceReinicio).toBeGreaterThan(-1)
    expect(indiceTroca).toBeGreaterThan(indiceReinicio)
  })

  it('pula_provedor_sem_suporte_a_ferramentas_quando_pedido_inclui_ferramentas', async () => {
    const semFerramentas = new ClienteDeProvedorFalso('google-ai-studio').responderCom({
      texto: 'chat simples',
      chamadas: [],
    })
    const comFerramentas = new ClienteDeProvedorFalso('groq').responderCom({
      texto: 'com ferramentas',
      chamadas: [],
    })

    const pool = new PoolDeProvedores({
      entradas: [
        {
          configuracao: criarConfig('google-ai-studio', 1, { suportaFerramentas: false }),
          cliente: semFerramentas,
        },
        {
          configuracao: criarConfig('groq', 2, { suportaFerramentas: true }),
          cliente: comFerramentas,
        },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio: new RelogioFalso(),
    })

    const respostaFerramenta = await pool.conversar({
      ...PEDIDO_SIMPLES,
      ferramentas: [{ nome: 'eco', descricao: 'eco', parametrosJson: { type: 'object' } }],
    })
    expect(respostaFerramenta.texto).toBe('com ferramentas')
    expect(semFerramentas.pedidosRecebidos).toHaveLength(0)

    const respostaSimples = await pool.conversar(PEDIDO_SIMPLES)
    expect(respostaSimples.texto).toBe('chat simples')
    expect(semFerramentas.pedidosRecebidos).toHaveLength(1)
  })

  it('mantem_provedor_preferido_mesmo_apos_retorno_de_prioridade_maior_e_ordena_por_qualidade_com_ferramentas', async () => {
    const relogio = new RelogioFalso(Date.UTC(2026, 0, 1, 12, 0, 0))
    const groq = new ClienteDeProvedorFalso('groq').responderCom({ texto: 'groq', chamadas: [] })
    const mistral = new ClienteDeProvedorFalso('mistral')
      .responderCom({ texto: 'mistral-1', chamadas: [] })
      .responderCom({ texto: 'mistral-2', chamadas: [] })

    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('groq', 1, { qualidade: 1 }), cliente: groq },
        { configuracao: criarConfig('mistral', 2, { qualidade: 3 }), cliente: mistral },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio,
    })

    const comFerramentas = await pool.conversar({
      ...PEDIDO_SIMPLES,
      ferramentas: [{ nome: 'eco', descricao: 'eco', parametrosJson: { type: 'object' } }],
    })
    expect(comFerramentas.texto).toBe('mistral-1')

    const fixo = await pool.conversar({
      ...PEDIDO_SIMPLES,
      preferenciaDeProvedorId: 'mistral',
    })
    expect(fixo.texto).toBe('mistral-2')
    expect(groq.pedidosRecebidos).toHaveLength(0)
  })

  it('pula_provedor_por_limite_de_tokens_por_requisicao_e_respeita_janela_de_60_segundos', async () => {
    const relogio = new RelogioFalso(Date.UTC(2026, 0, 1, 12, 0, 0))
    const pequeno = new ClienteDeProvedorFalso('groq')
      .responderCom({ texto: 'groq-1', chamadas: [], uso: { entrada: 65, saida: 32 } })
      .responderCom({ texto: 'groq-apos-janela', chamadas: [] })
    const grande = new ClienteDeProvedorFalso('gemini')
      .responderCom({ texto: 'gemini-grande', chamadas: [] })
      .responderCom({ texto: 'gemini-tpm', chamadas: [] })

    const pool = new PoolDeProvedores({
      entradas: [
        {
          configuracao: criarConfig('groq', 1, {
            limiteDeTokensPorRequisicao: 80,
            limiteDeTokensPorMinuto: 100,
          }),
          cliente: pequeno,
        },
        {
          configuracao: criarConfig('gemini', 2, { limiteDeContexto: 1_000_000 }),
          cliente: grande,
        },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio,
    })

    const pedidoGrande: PedidoDeConversa = {
      mensagens: [{ papel: 'usuario', conteudo: 'a'.repeat(500) }],
    }
    expect((await pool.conversar(pedidoGrande)).texto).toBe('gemini-grande')
    expect(pequeno.pedidosRecebidos).toHaveLength(0)

    expect((await pool.conversar(PEDIDO_SIMPLES)).texto).toBe('groq-1')
    expect((await pool.conversar(PEDIDO_SIMPLES)).texto).toBe('gemini-tpm')

    relogio.avancarMilissegundos(61_000)
    expect((await pool.conversar(PEDIDO_SIMPLES)).texto).toBe('groq-apos-janela')
  })

  it('aguarda_cooldown_curto_no_mesmo_provedor_sem_trocar_de_modelo', async () => {
    const agora = Date.UTC(2026, 0, 1, 12, 0, 0)
    const relogio = new RelogioFalso(agora)
    const barramento = new BarramentoDeEventosFalso()
    const esperas: number[] = []
    const mistral = new ClienteDeProvedorFalso('mistral')
      .falharCom(
        LimiteDoProvedorAtingido.paraProvedor('mistral', new Date(agora + 1_000).toISOString()),
      )
      .responderCom({ texto: 'mistral-apos-1s', chamadas: [] })
    const openrouter = new ClienteDeProvedorFalso('openrouter').responderCom({
      texto: 'nao-deveria-trocar',
      chamadas: [],
    })

    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('mistral', 1), cliente: mistral },
        { configuracao: criarConfig('openrouter', 2), cliente: openrouter },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio,
      barramentoDeEventos: barramento,
      aguardarMs: async (ms) => {
        esperas.push(ms)
        relogio.avancarMilissegundos(ms)
      },
    })

    const resposta = await pool.conversar(PEDIDO_SIMPLES)
    expect(resposta.texto).toBe('mistral-apos-1s')
    expect(esperas).toEqual([1_000])
    expect(openrouter.pedidosRecebidos).toHaveLength(0)
    expect(barramento.eventosEmitidos.some((e) => e.tipo === 'ProvedorTrocado')).toBe(false)
  })

  it('aprende_teto_observado_em_tokens_excedidos_e_escolhe_provedor_maior_antes_de_falhar', async () => {
    const groq = new ClienteDeProvedorFalso('groq').falharCom(
      ErroDeComunicacaoComProvedor.respostaHttp('groq', 413, 'Request too large'),
    )
    const gemini = new ClienteDeProvedorFalso('gemini')
      .responderCom({ texto: 'gemini-1', chamadas: [] })
      .responderCom({ texto: 'gemini-2', chamadas: [] })

    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: criarConfig('groq', 1, { limiteDeContexto: 131_072 }), cliente: groq },
        {
          configuracao: criarConfig('gemini', 2, { limiteDeContexto: 1_000_000 }),
          cliente: gemini,
        },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio: new RelogioFalso(),
    })

    const pedidoGrande: PedidoDeConversa = {
      mensagens: [{ papel: 'usuario', conteudo: 'x'.repeat(12_000) }],
    }
    expect((await pool.conversar(pedidoGrande)).texto).toBe('gemini-1')
    expect(groq.pedidosRecebidos).toHaveLength(1)

    expect((await pool.conversar(pedidoGrande)).texto).toBe('gemini-2')
    expect(groq.pedidosRecebidos).toHaveLength(1)
  })

  it('evita_openrouter_free_como_provedor_inicial_quando_ha_provedor_deterministico', async () => {
    const configOpenRouter = criarConfig('openrouter', 1, { modelo: 'openrouter/free' })
    const configGroq = criarConfig('groq', 2, { modelo: 'qwen/qwen3.8-27b' })
    expect(escolherProvedorInicial([configOpenRouter, configGroq])?.id).toBe('groq')

    const openrouter = new ClienteDeProvedorFalso('openrouter').responderCom({
      texto: 'fallback-openrouter',
      chamadas: [],
    })
    const groq = new ClienteDeProvedorFalso('groq').responderCom({
      texto: 'deterministico-groq',
      chamadas: [],
    })
    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: configOpenRouter, cliente: openrouter },
        { configuracao: configGroq, cliente: groq },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio: new RelogioFalso(),
    })

    expect((await pool.conversar(PEDIDO_SIMPLES)).texto).toBe('deterministico-groq')
    expect(openrouter.pedidosRecebidos).toHaveLength(0)
  })
})
