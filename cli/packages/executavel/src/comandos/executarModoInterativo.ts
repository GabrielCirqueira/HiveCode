import { createInterface } from 'node:readline/promises'
import { executarModoTui } from '@executavel/comandos/executarModoTui'
import { criarPonteDeAprovacao } from '@executavel/composicao/criarPonteDeAprovacao'
import {
  type AplicacaoMontada,
  montarAplicacao,
  type OpcoesDeMontagem,
} from '@executavel/composicao/montarAplicacao'
import type {
  DecisaoDeAprovacao,
  Mensagem,
  PedidoDeAprovacao,
  Sessao,
  SolicitadorDeAprovacao,
} from '@hivecode/core'
import { formatarEventoParaExibicao, obterTituloDaInterface } from '@hivecode/tui'

export type OpcoesDoModoInterativo = {
  readonly montagem?: OpcoesDeMontagem
  readonly criarAplicacao?: (opcoes: OpcoesDeMontagem) => Promise<AplicacaoMontada>
  readonly lerLinha?: (prompt: string) => Promise<string | null>
  readonly escreverSaida?: (texto: string) => void
}

type EstadoDaSessaoInterativa = {
  sessao: Sessao
  historico: readonly Mensagem[]
}

function criarSolicitadorTerminal(
  lerLinha: (prompt: string) => Promise<string | null>,
): SolicitadorDeAprovacao {
  return {
    async solicitar(pedido: PedidoDeAprovacao): Promise<DecisaoDeAprovacao> {
      const resposta = await lerLinha(
        `Permitir ${pedido.acao} (${pedido.detalhe})? [s] uma vez / [a] sempre / [n] negar: `,
      )
      const normalizada = resposta?.trim().toLowerCase() ?? 'n'
      if (normalizada === 'a') {
        return 'permitir_sempre'
      }
      if (normalizada === 's' || normalizada === 'y') {
        return 'permitir_uma_vez'
      }
      return 'negar'
    },
  }
}

async function processarComandoDeBarra(
  entrada: string,
  aplicacao: AplicacaoMontada,
  estado: EstadoDaSessaoInterativa,
  escrever: (texto: string) => void,
): Promise<boolean> {
  const contexto = aplicacao.criarContextoDeComando(estado.sessao.id)
  const acao = await aplicacao.comandosDeBarra.executar(entrada, contexto)
  escrever(`${acao.texto}\n`)
  switch (acao.tipo) {
    case 'encerrar':
      return true
    case 'limpar_contexto':
      estado.historico = []
      return false
    case 'nova_sessao':
      estado.historico = []
      estado.sessao = aplicacao.sessaoAtiva.criarNova(`sessao-${Date.now()}`)
      return false
    case 'trocar_modelo':
      aplicacao.trocarModelo(acao.provedorId, acao.modelo)
      return false
    case 'retomar_sessao': {
      const carregada = await aplicacao.sessaoAtiva.retomar(acao.sessaoId)
      if (carregada) {
        estado.sessao = carregada
        estado.historico = carregada.mensagens
      }
      return false
    }
    case 'trocar_tema':
    case 'alternar_detalhes':
    case 'copiar_respostas':
    case 'mensagem':
      return false
  }
}

function criarLeitorPadrao(): {
  readonly lerLinha: (prompt: string) => Promise<string | null>
  readonly fechar: () => void
} {
  const leitor = createInterface({ input: process.stdin, output: process.stdout })
  return {
    lerLinha: async (prompt: string) => {
      try {
        return await leitor.question(prompt)
      } catch {
        return null
      }
    },
    fechar: () => leitor.close(),
  }
}

async function processarEntrada(
  entrada: string,
  aplicacao: AplicacaoMontada,
  estado: EstadoDaSessaoInterativa,
  escrever: (texto: string) => void,
): Promise<boolean> {
  if (aplicacao.comandosDeBarra.ehComandoDeBarra(entrada)) {
    return await processarComandoDeBarra(entrada, aplicacao, estado, escrever)
  }
  aplicacao.criarContextoDeComando(estado.sessao.id)
  const resultado = await aplicacao.loop.executar(entrada, {
    historicoAnterior: estado.historico,
  })
  estado.historico = resultado.historico
  estado.sessao = await aplicacao.sessaoAtiva.registrarHistorico(estado.sessao, resultado.historico)
  escrever(`${resultado.respostaFinal}\n`)
  return false
}

async function executarLacoInterativo(
  lerLinha: (prompt: string) => Promise<string | null>,
  aplicacao: AplicacaoMontada,
  estado: EstadoDaSessaoInterativa,
  escrever: (texto: string) => void,
): Promise<void> {
  while (true) {
    const linha = await lerLinha('> ')
    if (linha === null) {
      return
    }
    const entrada = linha.trim()
    if (entrada.length === 0) {
      continue
    }
    const encerrar = await processarEntrada(entrada, aplicacao, estado, escrever)
    if (encerrar) {
      return
    }
  }
}

export async function executarModoInterativo(opcoes: OpcoesDoModoInterativo = {}): Promise<number> {
  const usarTui =
    !opcoes.lerLinha &&
    !opcoes.escreverSaida &&
    Boolean(process.stdin.isTTY && process.stdout.isTTY)
  if (usarTui) {
    const ponte = criarPonteDeAprovacao()
    const fabrica = opcoes.criarAplicacao ?? montarAplicacao
    const aplicacao = await fabrica({
      solicitador: ponte,
      ...opcoes.montagem,
    })
    try {
      return await executarModoTui(aplicacao, undefined, ponte)
    } finally {
      aplicacao.encerrar()
    }
  }
  const leitorPadrao = opcoes.lerLinha ? undefined : criarLeitorPadrao()
  const lerLinha = opcoes.lerLinha ?? leitorPadrao?.lerLinha ?? (async () => null)
  const escrever = opcoes.escreverSaida ?? ((texto: string) => process.stdout.write(texto))
  const fabrica = opcoes.criarAplicacao ?? montarAplicacao
  const aplicacao = await fabrica({
    solicitador: criarSolicitadorTerminal(lerLinha),
    ...opcoes.montagem,
  })
  const cancelar = aplicacao.barramento.inscrever((evento) => {
    const formatado = formatarEventoParaExibicao(evento)
    escrever(evento.tipo === 'TextoRecebido' ? formatado : `\n${formatado}\n`)
  })
  const estado: EstadoDaSessaoInterativa = {
    sessao: aplicacao.sessaoAtiva.criarNova(`sessao-${Date.now()}`),
    historico: [],
  }
  escrever(
    `${obterTituloDaInterface()} — pronto em ${aplicacao.tempoDeMontagemMs}ms. Digite /ajuda ou /sair.\n`,
  )
  try {
    await executarLacoInterativo(lerLinha, aplicacao, estado, escrever)
    return 0
  } finally {
    cancelar()
    aplicacao.encerrar()
    leitorPadrao?.fechar()
  }
}
