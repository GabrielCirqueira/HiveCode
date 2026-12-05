import {
  type CapacidadeDeProvedor,
  ClienteOpenAiCompativel,
  type ConfiguracaoDeProvedor,
  type DefinicaoDeFerramenta,
  type Mensagem,
  ocultarSegredos,
} from '@hivecode/core'
import { z } from 'zod'

const TEMPO_LIMITE_TESTE_MS = 15_000
const LIMITE_ERRO_CURTO = 140

const EsquemaDeEco = z.object({
  texto: z.string().min(1),
})

const FERRAMENTA_ECO: DefinicaoDeFerramenta = {
  nome: 'eco',
  descricao: 'Devolve o texto recebido para teste de ferramentas.',
  parametrosJson: {
    type: 'object',
    properties: { texto: { type: 'string' } },
    required: ['texto'],
  },
}

export type OpcoesDeTesteDeFerramentas = {
  readonly provedor: ConfiguracaoDeProvedor
  readonly chave: string
  readonly buscarHttp: typeof fetch
  readonly agoraEmIso?: string
}

export type ResultadoDoTesteDeFerramentas = {
  readonly capacidade: CapacidadeDeProvedor
  readonly latenciaRodada1Ms: number
  readonly latenciaRodada2Ms: number
}

function resumirErroSeguro(erro: unknown, segredos: readonly string[]): string {
  const bruto = erro instanceof Error ? erro.message : 'erro desconhecido'
  return ocultarSegredos(bruto, segredos).slice(0, LIMITE_ERRO_CURTO)
}

async function testarStreamingSimples(cliente: ClienteOpenAiCompativel): Promise<boolean> {
  let recebeuTrecho = false
  try {
    const resposta = await cliente.conversar({
      mensagens: [{ papel: 'usuario', conteudo: 'Responda apenas: ok' }],
      aoReceberTrecho: (trecho) => {
        if (trecho.length > 0) {
          recebeuTrecho = true
        }
      },
    })
    return recebeuTrecho || resposta.texto.trim().length > 0
  } catch {
    return false
  }
}

async function executarSegundaRodada(
  cliente: ClienteOpenAiCompativel,
  mensagens: readonly Mensagem[],
): Promise<{ readonly suportaFerramentas: boolean; readonly latenciaMs: number }> {
  const inicio = performance.now()
  const resposta = await cliente.conversar({ mensagens, ferramentas: [FERRAMENTA_ECO] })
  return {
    suportaFerramentas: resposta.texto.trim().length > 0,
    latenciaMs: Math.round(performance.now() - inicio),
  }
}

async function executarDuasRodadas(
  cliente: ClienteOpenAiCompativel,
  provedor: ConfiguracaoDeProvedor,
  testadoEm: string,
): Promise<ResultadoDoTesteDeFerramentas> {
  const inicio1 = performance.now()
  const mensagens1: readonly Mensagem[] = [
    { papel: 'usuario', conteudo: "Chame a ferramenta eco com o texto 'ok'." },
  ]
  const resposta1 = await cliente.conversar({
    mensagens: mensagens1,
    ferramentas: [FERRAMENTA_ECO],
  })
  const latenciaRodada1Ms = Math.round(performance.now() - inicio1)
  const chamada = resposta1.chamadas.find((item) => item.nome === 'eco')
  const validado = chamada ? EsquemaDeEco.safeParse(chamada.argumentos) : undefined
  if (!chamada || !validado?.success) {
    return {
      capacidade: {
        suportaFerramentas: false,
        suportaStreaming: await testarStreamingSimples(cliente),
        latenciaMs: latenciaRodada1Ms,
        modeloTestado: provedor.modelo,
        testadoEm,
        erro: 'o modelo não retornou uma chamada válida para a ferramenta eco',
      },
      latenciaRodada1Ms,
      latenciaRodada2Ms: 0,
    }
  }
  const rodada2 = await executarSegundaRodada(cliente, [
    ...mensagens1,
    {
      papel: 'assistente',
      conteudo: resposta1.texto,
      chamadasDeFerramenta: resposta1.chamadas,
      provedorId: provedor.id,
    },
    { papel: 'ferramenta', chamadaId: chamada.id, conteudo: validado.data.texto },
  ])
  return {
    capacidade: {
      suportaFerramentas: rodada2.suportaFerramentas,
      suportaStreaming: await testarStreamingSimples(cliente),
      latenciaMs: latenciaRodada1Ms + rodada2.latenciaMs,
      modeloTestado: provedor.modelo,
      testadoEm,
      ...(rodada2.suportaFerramentas
        ? {}
        : { erro: 'resposta final vazia após retorno da ferramenta' }),
    },
    latenciaRodada1Ms,
    latenciaRodada2Ms: rodada2.latenciaMs,
  }
}

export async function executarTesteDeFerramentas(
  opcoes: OpcoesDeTesteDeFerramentas,
): Promise<ResultadoDoTesteDeFerramentas> {
  const { provedor, chave, buscarHttp } = opcoes
  const testadoEm = opcoes.agoraEmIso ?? new Date().toISOString()
  const cliente = new ClienteOpenAiCompativel({
    id: provedor.id,
    urlBase: provedor.urlBase,
    modelo: provedor.modelo,
    chaveDeApi: chave,
    tempoLimiteMs: TEMPO_LIMITE_TESTE_MS,
    buscarHttp,
  })
  const inicio = performance.now()
  try {
    return await executarDuasRodadas(cliente, provedor, testadoEm)
  } catch (erro) {
    const latenciaMs = Math.round(performance.now() - inicio)
    return {
      capacidade: {
        suportaFerramentas: false,
        suportaStreaming: false,
        latenciaMs,
        modeloTestado: provedor.modelo,
        testadoEm,
        erro: resumirErroSeguro(erro, [chave]),
      },
      latenciaRodada1Ms: latenciaMs,
      latenciaRodada2Ms: 0,
    }
  }
}
