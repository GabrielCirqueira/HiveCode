import { describe, expect, it } from 'bun:test'
import {
  criarEstadoInicialDaInterface,
  reduzirEstadoDaInterface,
} from '@tui/estado/EstadoDaInterface'

describe('reduzirEstadoDaInterface', () => {
  it('processa_streaming_eventos_do_agente_contexto_e_troca_de_tema', () => {
    let estado = criarEstadoInicialDaInterface({
      provedorInicial: 'groq',
      modeloInicial: 'llama-3.3-70b',
      tituloInicialDaSessao: 'Nova sessão',
      nomeDoTemaInicial: 'escuro',
    })

    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'EnviarEntradaDoUsuario',
      texto: 'explique o projeto',
    })
    expect(estado.ocupado).toBe(true)
    expect(estado.itens).toHaveLength(1)

    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: { tipo: 'FerramentaIniciada', nome: 'ler_arquivo' },
    })
    expect(estado.ferramentaAtual).toBe('ler_arquivo')

    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: { tipo: 'FerramentaConcluida', nome: 'ler_arquivo', sucesso: true },
    })
    expect(estado.ferramentaAtual).toBeUndefined()

    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: {
        tipo: 'ProvedorTrocado',
        de: 'groq',
        para: 'cerebras',
        modeloDe: 'llama-3.3-70b',
        modeloPara: 'qwen-3',
        motivo: 'limite',
        voltaEmSegundos: 12,
      },
    })
    expect(estado.provedorAtivo).toBe('cerebras')
    expect(estado.modeloAtivo).toBe('qwen-3')
    expect(estado.itens.at(-1)?.texto).toContain('volta em 12s')

    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: { tipo: 'ProvedorEmUso', provedorId: 'mistral', modelo: 'codestral-latest' },
    })
    expect(estado.provedorAtivo).toBe('mistral')
    expect(estado.modeloAtivo).toBe('codestral-latest')

    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: { tipo: 'TextoRecebido', trecho: 'Olá ' },
    })
    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: { tipo: 'TextoRecebido', trecho: 'mundo' },
    })
    expect(estado.textoEmStreaming).toBe('Olá mundo')

    estado = reduzirEstadoDaInterface(estado, { tipo: 'FinalizarTurno' })
    expect(estado.ocupado).toBe(false)
    expect(estado.textoEmStreaming).toBe('')
    expect(estado.itens.at(-1)?.texto).toBe('Olá mundo')

    estado = reduzirEstadoDaInterface(estado, { tipo: 'AlternarTema' })
    expect(estado.nomeDoTema).toBe('claro')
    estado = reduzirEstadoDaInterface(estado, { tipo: 'DefinirTema', tema: 'escuro' })
    expect(estado.nomeDoTema).toBe('escuro')

    estado = reduzirEstadoDaInterface(estado, { tipo: 'LimparConversa' })
    expect(estado.itens).toHaveLength(0)
  })

  it('descarta_texto_em_streaming_ao_receber_RespostaReiniciada', () => {
    let estado = criarEstadoInicialDaInterface({
      provedorInicial: 'groq',
      modeloInicial: 'qwen',
      tituloInicialDaSessao: 'Nova sessão',
      nomeDoTemaInicial: 'escuro',
    })
    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: { tipo: 'TextoRecebido', trecho: 'Texto parcial ' },
    })
    expect(estado.textoEmStreaming).toBe('Texto parcial ')

    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: { tipo: 'RespostaReiniciada' },
    })
    expect(estado.textoEmStreaming).toBe('')
  })

  it('agrupa_ferramentas_recolhidas_descarta_texto_intermediario_e_expande_com_detalhes', () => {
    let estado = criarEstadoInicialDaInterface({
      provedorInicial: 'groq',
      modeloInicial: 'qwen',
      tituloInicialDaSessao: 'Nova sessão',
      nomeDoTemaInicial: 'escuro',
    })
    estado = reduzirEstadoDaInterface(estado, { tipo: 'EnviarEntradaDoUsuario', texto: 'analise' })
    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: { tipo: 'TextoRecebido', trecho: 'Vou ler os arquivos...' },
    })
    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: { tipo: 'FerramentaIniciada', nome: 'lerArquivo', alvo: 'src/a.ts' },
    })
    expect(estado.textoEmStreaming).toBe('')
    expect(estado.atividade?.rotulo).toBe('Lendo')
    expect(estado.atividade?.alvo).toBe('src/a.ts')

    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: { tipo: 'FerramentaConcluida', nome: 'lerArquivo', sucesso: true, alvo: 'src/a.ts' },
    })
    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: { tipo: 'FerramentaIniciada', nome: 'listarArquivos', alvo: 'src' },
    })
    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: { tipo: 'FerramentaConcluida', nome: 'listarArquivos', sucesso: true, alvo: 'src' },
    })
    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: {
        tipo: 'FerramentaConcluida',
        nome: 'buscarTexto',
        sucesso: false,
        motivo: 'regex inválida',
      },
    })
    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'RegistrarRespostaDoAssistente',
      texto: 'Análise final pronta.',
    })

    expect(estado.atividade).toBeUndefined()
    expect(estado.itens.some((i) => i.texto.includes('Executando'))).toBe(false)
    expect(estado.itens.some((i) => i.texto.includes('Vou ler os arquivos'))).toBe(false)
    const grupoItem = estado.itens.find((i) => i.tipo === 'grupo_ferramentas')
    expect(grupoItem?.texto).toContain('▸ Leu 1 arquivo · listou 1 pasta · 1 busca · 1 falha')
    expect(estado.itens.some((i) => i.tipo === 'erro' && i.texto.includes('regex inválida'))).toBe(
      true,
    )

    estado = reduzirEstadoDaInterface(estado, { tipo: 'AlternarDetalhesUltimoGrupo' })
    const expandido = estado.itens.find((i) => i.tipo === 'grupo_ferramentas')
    expect(expandido?.grupo?.expandido).toBe(true)
    expect(expandido?.texto.startsWith('▾')).toBe(true)
  })

  it('evita_spam_de_sistema_em_troca_de_provedor_e_aprovacao_solicitada', () => {
    let estado = criarEstadoInicialDaInterface({
      provedorInicial: 'groq',
      modeloInicial: 'qwen',
      tituloInicialDaSessao: 'Nova sessão',
      nomeDoTemaInicial: 'escuro',
    })
    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: {
        tipo: 'AprovacaoSolicitada',
        acao: 'executar_comando',
        detalhe: 'git status',
      },
    })
    expect(estado.itens).toHaveLength(0)
    expect(estado.avisoDeStatus?.texto).toContain('Aguardando aprovação')
    expect(estado.grupoEmAndamento?.notas?.[0]).toContain('git status')

    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: {
        tipo: 'ProvedorTrocado',
        de: 'groq',
        para: 'mistral',
        modeloDe: 'qwen',
        modeloPara: 'codestral-latest',
        motivo: 'limite',
        voltaEmSegundos: 30,
      },
    })
    expect(estado.itens).toHaveLength(1)
    expect(estado.itens[0]?.compacto).toBe(true)
    expect(estado.avisoDeStatus?.texto).toContain('groq → mistral')
    expect(estado.grupoEmAndamento?.notas).toHaveLength(2)

    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: {
        tipo: 'FerramentaConcluida',
        nome: 'executarComando',
        sucesso: true,
        alvo: 'make push',
        saidaResumida: 'Código de saída: 1\nstderr: erro de autenticação',
      },
    })
    expect(estado.grupoEmAndamento?.itens.at(-1)?.saidaResumida).toContain('Código de saída: 1')

    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: { tipo: 'FerramentaIniciada', nome: 'editarArquivo', tokensDaChamada: 42 },
    })
    estado = reduzirEstadoDaInterface(estado, {
      tipo: 'AplicarEventoDoAgente',
      evento: { tipo: 'TextoRecebido', trecho: '12345678' },
    })
    expect(estado.tokensNoTurno).toBe(44)
  })
})
