import { describe, expect, it } from 'bun:test'
import { z } from 'zod'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import { LimiteDoProvedorAtingido } from '@/dominio/erros/LimiteDoProvedorAtingido'
import type { EventoDoAgente } from '@/dominio/eventos/EventoDoAgente'
import type { Ferramenta } from '@/portas/agente/Ferramenta'
import { RepositorioDeSessaoFalso } from '@/suporte-de-testes/agente/RepositorioDeSessaoFalso'
import { SolicitadorDeAprovacaoFalso } from '@/suporte-de-testes/agente/SolicitadorDeAprovacaoFalso'
import { BarramentoDeEventosFalso } from '@/suporte-de-testes/observabilidade/BarramentoDeEventosFalso'
import { ClienteDeProvedorFalso } from '@/suporte-de-testes/provedores/ClienteDeProvedorFalso'
import { FonteDeConfiguracaoFalsa } from '@/suporte-de-testes/provedores/FonteDeConfiguracaoFalsa'
import { RegistradorDeUsoFalso } from '@/suporte-de-testes/provedores/RegistradorDeUsoFalso'
import { ExecutorDeComandosFalso } from '@/suporte-de-testes/sistema/ExecutorDeComandosFalso'
import { RelogioFalso } from '@/suporte-de-testes/sistema/RelogioFalso'
import { SistemaDeArquivosFalso } from '@/suporte-de-testes/sistema/SistemaDeArquivosFalso'

describe('Fakes das portas do núcleo', () => {
  it('reproduz_respostas_e_falhas_programadas_no_cliente_de_provedor_falso', async () => {
    const cliente = new ClienteDeProvedorFalso('provedor-a')
      .responderCom({ texto: 'olá', chamadas: [] })
      .falharCom(LimiteDoProvedorAtingido.paraProvedor('provedor-a'))

    const primeira = await cliente.conversar({
      mensagens: [{ papel: 'usuario', conteudo: 'oi' }],
    })

    expect(primeira.texto).toBe('olá')
    expect(cliente.pedidosRecebidos).toHaveLength(1)
    await expect(
      cliente.conversar({ mensagens: [{ papel: 'usuario', conteudo: 'de novo' }] }),
    ).rejects.toBeInstanceOf(LimiteDoProvedorAtingido)
  })

  it('controla_tempo_em_utc_no_relogio_falso', () => {
    const relogio = new RelogioFalso(Date.UTC(2026, 5, 10, 10, 0, 0))

    relogio.avancarMilissegundos(60_000)

    expect(relogio.agoraEmIsoUtc()).toBe('2026-06-10T10:01:00.000Z')
    expect(relogio.agoraEmMilissegundos()).toBe(Date.UTC(2026, 5, 10, 10, 1, 0))
    expect(relogio.agora().toISOString()).toBe('2026-06-10T10:01:00.000Z')

    relogio.definir(Date.UTC(2026, 6, 1, 0, 0, 0))
    expect(relogio.agoraEmIsoUtc()).toBe('2026-07-01T00:00:00.000Z')
  })

  it('le_escreve_lista_e_bloqueia_caminhos_fora_do_projeto_no_sistema_de_arquivos_falso', async () => {
    const fs = new SistemaDeArquivosFalso({ 'src/app.ts': 'export const a = 1' })

    expect(await fs.existe('src/app.ts')).toBe(true)
    expect(await fs.lerTexto('src/app.ts')).toBe('export const a = 1')

    await fs.escreverTexto('src/novo.ts', 'export const b = 2')
    expect(await fs.listar('src')).toEqual(['src/app.ts', 'src/novo.ts'])

    await expect(fs.lerTexto('../fora.ts')).rejects.toBeInstanceOf(ArquivoForaDoProjeto)
    await expect(fs.escreverTexto('/etc/passwd', 'x')).rejects.toBeInstanceOf(ArquivoForaDoProjeto)
  })

  it('salva_busca_lista_e_remove_sessoes_no_repositorio_falso', async () => {
    const repositorio = new RepositorioDeSessaoFalso()

    await repositorio.salvar({
      id: 'sessao-1',
      titulo: 'Primeira',
      criadaEmUtc: '2026-01-01T00:00:00.000Z',
      atualizadaEmUtc: '2026-01-01T00:01:00.000Z',
      mensagens: [{ papel: 'usuario', conteudo: 'teste' }],
    })

    const encontrada = await repositorio.buscarPorId('sessao-1')
    expect(encontrada?.titulo).toBe('Primeira')
    expect(await repositorio.listar()).toEqual([
      {
        id: 'sessao-1',
        titulo: 'Primeira',
        criadaEmUtc: '2026-01-01T00:00:00.000Z',
        atualizadaEmUtc: '2026-01-01T00:01:00.000Z',
        quantidadeDeMensagens: 1,
      },
    ])

    await repositorio.remover('sessao-1')
    expect(await repositorio.buscarPorId('sessao-1')).toBeUndefined()
  })

  it('notifica_e_cancela_inscricao_no_barramento_de_eventos_falso', () => {
    const barramento = new BarramentoDeEventosFalso()
    const recebidos: EventoDoAgente[] = []
    const cancelar = barramento.inscrever((evento) => {
      recebidos.push(evento)
    })

    barramento.emitir({ tipo: 'TextoRecebido', trecho: 'parte 1' })
    cancelar()
    barramento.emitir({ tipo: 'TextoRecebido', trecho: 'parte 2' })

    expect(recebidos).toHaveLength(1)
    expect(barramento.eventosEmitidos).toHaveLength(2)
  })

  it('registra_uso_configuracao_comandos_e_aprovacoes_nos_fakes_restantes', async () => {
    const fonte = new FonteDeConfiguracaoFalsa()
    fonte.definir({
      provedores: [
        {
          id: 'groq',
          urlBase: 'https://api.groq.com/openai/v1',
          modelo: 'llama-3.3-70b-versatile',
          variavelDaChave: 'GROQ_API_KEY',
          prioridade: 1,
          tipoDeCota: 'dia',
          privacidade: 'nao_treina',
          ligado: true,
        },
      ],
    })
    expect((await fonte.carregar()).provedores).toHaveLength(1)

    const registrador = new RegistradorDeUsoFalso()
    await registrador.registrar({
      provedorId: 'groq',
      modelo: 'llama-3.3-70b-versatile',
      resultado: 'ok',
      tokensDeEntrada: 10,
      tokensDeSaida: 5,
      ocorridoEmUtc: '2026-01-01T00:00:00.000Z',
    })
    expect(registrador.registros).toHaveLength(1)
    registrador.falharAoRegistrar(new Error('disco cheio'))
    await expect(
      registrador.registrar({
        provedorId: 'groq',
        modelo: 'llama-3.3-70b-versatile',
        resultado: 'erro',
        ocorridoEmUtc: '2026-01-01T00:00:01.000Z',
      }),
    ).rejects.toThrow('disco cheio')

    const executor = new ExecutorDeComandosFalso().responderCom({
      codigoDeSaida: 0,
      saidaPadrao: 'ok',
      saidaDeErro: '',
      foiTruncado: false,
      expirouTempoLimite: false,
    })
    const saida = await executor.executar({
      comando: 'bun test',
      diretorioDeTrabalho: '/projeto',
      tempoLimiteMs: 5000,
      limiteDeSaidaEmBytes: 1024,
    })
    expect(saida.saidaPadrao).toBe('ok')
    expect(executor.comandosExecutados).toHaveLength(1)

    const aprovador = new SolicitadorDeAprovacaoFalso('negar').decidirCom('permitir_uma_vez')
    expect(
      await aprovador.solicitar({ acao: 'escreverArquivo', alvo: 'a.ts', detalhe: 'criar' }),
    ).toBe('permitir_uma_vez')
    expect(
      await aprovador.solicitar({ acao: 'executarComando', alvo: 'rm -rf', detalhe: 'apagar' }),
    ).toBe('negar')
  })

  it('valida_argumentos_da_porta_ferramenta_com_zod', async () => {
    const esquema = z.object({ texto: z.string().min(1) })
    const ferramenta: Ferramenta<z.infer<typeof esquema>> = {
      nome: 'eco',
      descricao: 'Devolve o texto informado.',
      esquema,
      async executar(argumentos) {
        return { tipo: 'sucesso', saida: argumentos.texto }
      },
    }

    const argumentos = ferramenta.esquema.parse({ texto: 'ok' })
    const resultado = await ferramenta.executar(argumentos, { raizDoProjeto: '/projeto' })
    expect(resultado).toEqual({ tipo: 'sucesso', saida: 'ok' })
  })
})
