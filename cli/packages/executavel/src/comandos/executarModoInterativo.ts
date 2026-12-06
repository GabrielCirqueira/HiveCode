import { createInterface } from 'node:readline/promises'
import type { OpcoesDeRetomadaCli } from '@executavel/comandos/analisarArgumentosDeRetomada'
import { executarModoTui } from '@executavel/comandos/executarModoTui'
import { resolverRetomadaInicial } from '@executavel/comandos/executarRetomada'
import {
  type EstadoDaSessaoInterativa,
  processarComandoDeBarraInterativo,
} from '@executavel/comandos/processarComandoDeBarraInterativo'
import { exigirVinculoDaSessao } from '@executavel/comandos/verificarVinculacaoInicial'
import { criarPonteDeAprovacao } from '@executavel/composicao/criarPonteDeAprovacao'
import {
  type AplicacaoMontada,
  montarAplicacao,
  type OpcoesDeMontagem,
} from '@executavel/composicao/montarAplicacao'
import type { DecisaoDeAprovacao, PedidoDeAprovacao, SolicitadorDeAprovacao } from '@hivecode/core'
import { formatarEventoParaExibicao, obterTituloDaInterface } from '@hivecode/tui'

export type OpcoesDoModoInterativo = {
  readonly montagem?: OpcoesDeMontagem
  readonly retomada?: OpcoesDeRetomadaCli
  readonly criarAplicacao?: (opcoes: OpcoesDeMontagem) => Promise<AplicacaoMontada>
  readonly lerLinha?: (prompt: string) => Promise<string | null>
  readonly escreverSaida?: (texto: string) => void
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
      return normalizada === 's' || normalizada === 'y' ? 'permitir_uma_vez' : 'negar'
    },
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
    return await processarComandoDeBarraInterativo(entrada, aplicacao, estado, escrever)
  }
  try {
    const resultado = await aplicacao.loop.executar(entrada, {
      historicoAnterior: estado.historico,
    })
    estado.historico = resultado.historico
    estado.sessao = await aplicacao.sessaoAtiva.registrarHistorico(
      estado.sessao,
      resultado.historico,
    )
    escrever(`${resultado.respostaFinal}\n`)
  } catch (erro: unknown) {
    const mensagem = erro instanceof Error ? erro.message : String(erro)
    escrever(`\nErro: ${mensagem}\n`)
  }
  return false
}

async function iniciarTuiInterativa(opcoes: OpcoesDoModoInterativo): Promise<number> {
  const leitor = criarLeitorPadrao()
  try {
    const permitido = await exigirVinculoDaSessao(
      opcoes.montagem?.diretorioHome,
      leitor.lerLinha,
      (texto) => {
        process.stdout.write(texto)
      },
    )
    if (!permitido) {
      return 1
    }
  } finally {
    leitor.fechar()
  }
  const ponte = criarPonteDeAprovacao()
  const aplicacao = await (opcoes.criarAplicacao ?? montarAplicacao)({
    solicitador: ponte,
    ...opcoes.montagem,
  })
  const leitorDaRetomada = criarLeitorPadrao()
  try {
    const retomada = await resolverRetomadaInicial(
      aplicacao,
      opcoes.retomada ?? { continuarMaisRecente: false },
      leitorDaRetomada.lerLinha,
    )
    if (retomada.erro) {
      process.stderr.write(`${retomada.erro}\n`)
      return 1
    }
    if (retomada.aviso) {
      process.stdout.write(`${retomada.aviso}\n`)
    }
    return await executarModoTui(aplicacao, undefined, ponte, retomada.sessao)
  } finally {
    leitorDaRetomada.fechar()
    aplicacao.encerrar()
  }
}

async function executarLacoRepl(
  aplicacao: AplicacaoMontada,
  estado: EstadoDaSessaoInterativa,
  lerLinha: (prompt: string) => Promise<string | null>,
  escrever: (texto: string) => void,
): Promise<number> {
  escrever(
    `${obterTituloDaInterface()} — pronto em ${aplicacao.tempoDeMontagemMs}ms. Digite /ajuda ou /sair.\n`,
  )
  while (true) {
    const linha = await lerLinha('hivecode> ')
    if (linha === null) {
      return 0
    }
    const entrada = linha.trim()
    if (entrada.length > 0 && (await processarEntrada(entrada, aplicacao, estado, escrever))) {
      return 0
    }
  }
}

function recusarSemConta(leitor: { fechar: () => void } | undefined): number {
  leitor?.fechar()
  return 1
}

async function iniciarReplInterativo(opcoes: OpcoesDoModoInterativo): Promise<number> {
  const leitorPadrao = opcoes.lerLinha ? undefined : criarLeitorPadrao()
  const lerLinha = opcoes.lerLinha ?? leitorPadrao?.lerLinha ?? (async () => null)
  const escrever = opcoes.escreverSaida ?? ((texto: string) => process.stdout.write(texto))
  if (!(await exigirVinculoDaSessao(opcoes.montagem?.diretorioHome, lerLinha, escrever))) {
    return recusarSemConta(leitorPadrao)
  }
  const aplicacao = await (opcoes.criarAplicacao ?? montarAplicacao)({
    solicitador: criarSolicitadorTerminal(lerLinha),
    ...opcoes.montagem,
  })
  const cancelar = aplicacao.barramento.inscrever((evento) => {
    const formatado = formatarEventoParaExibicao(evento)
    escrever(evento.tipo === 'TextoRecebido' ? formatado : `\n${formatado}\n`)
  })
  try {
    const retomada = opcoes.retomada
      ? await resolverRetomadaInicial(aplicacao, opcoes.retomada)
      : {}
    if (retomada.erro) {
      escrever(`${retomada.erro}\n`)
      return 1
    }
    const sessaoInicial =
      retomada.sessao ??
      aplicacao.sessaoAtiva.criarNova(`sessao-${Date.now()}`, undefined, {
        diretorio: aplicacao.diretorioDoProjeto,
      })
    return await executarLacoRepl(
      aplicacao,
      { sessao: sessaoInicial, historico: sessaoInicial.mensagens },
      lerLinha,
      escrever,
    )
  } finally {
    cancelar()
    aplicacao.encerrar()
    leitorPadrao?.fechar()
  }
}

export async function executarModoInterativo(opcoes: OpcoesDoModoInterativo = {}): Promise<number> {
  const usarTui =
    !opcoes.lerLinha &&
    !opcoes.escreverSaida &&
    Boolean(process.stdin.isTTY && process.stdout.isTTY)
  return usarTui ? await iniciarTuiInterativa(opcoes) : await iniciarReplInterativo(opcoes)
}
