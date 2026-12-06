import { ligarJournalDaSessao } from '@executavel/composicao/ligarJournalDaSessao'
import {
  descarregarSessoesObservadas,
  observarSessao,
} from '@executavel/composicao/ligarSincronizacaoDaSessao'
import {
  type AplicacaoMontada,
  montarAplicacao,
  type OpcoesDeMontagem,
} from '@executavel/composicao/montarAplicacao'
import { tratarEventoDoAgente } from '@hivecode/core'

export type OpcoesDoModoRun = {
  readonly pedido: string
  readonly montagem?: OpcoesDeMontagem
  readonly criarAplicacao?: (opcoes: OpcoesDeMontagem) => Promise<AplicacaoMontada>
  readonly escreverSaida?: (texto: string) => void
}

export type ResultadoDoModoRun = {
  readonly codigoDeSaida: number
  readonly saida: string
}

function inscreverSaidaDoRun(entrada: {
  readonly aplicacao: AplicacaoMontada
  readonly opcoes: OpcoesDoModoRun
  readonly trechos: string[]
  readonly marcarStreaming: () => void
  readonly limparStreaming: () => void
}): () => void {
  return entrada.aplicacao.barramento.inscrever((evento) => {
    tratarEventoDoAgente(evento, {
      TextoRecebido: (e) => {
        entrada.marcarStreaming()
        entrada.trechos.push(e.trecho)
        entrada.opcoes.escreverSaida?.(e.trecho)
      },
      RespostaReiniciada: () => {
        entrada.trechos.length = 0
        entrada.limparStreaming()
      },
      ProvedorEmUso: () => {},
      FerramentaIniciada: () => {},
      FerramentaConcluida: () => {},
      ProvedorTrocado: () => {},
      AprovacaoSolicitada: () => {},
      ArquivoAlterado: () => {},
      ErroOcorrido: (e) => {
        entrada.opcoes.escreverSaida?.(`\n[aviso] ${e.mensagem}\n`)
      },
    })
  })
}

export async function executarModoRun(opcoes: OpcoesDoModoRun): Promise<ResultadoDoModoRun> {
  const pedido = opcoes.pedido.trim()
  if (pedido.length === 0) {
    return {
      codigoDeSaida: 1,
      saida: 'Informe um pedido para executar. Exemplo: hivecode run "corrija o teste"\n',
    }
  }
  const fabrica = opcoes.criarAplicacao ?? montarAplicacao
  const aplicacao = await fabrica({ modoAutomatico: true, ...opcoes.montagem })
  const trechos: string[] = []
  let recebeuStreaming = false
  const cancelarInscricao = inscreverSaidaDoRun({
    aplicacao,
    opcoes,
    trechos,
    marcarStreaming: () => {
      recebeuStreaming = true
    },
    limparStreaming: () => {
      recebeuStreaming = false
    },
  })
  try {
    const sessao = aplicacao.sessaoAtiva.criarNova(`run-${Date.now()}`)
    ligarJournalDaSessao({
      idDaSessao: sessao.id,
      diretorioHome: aplicacao.diretorioHome,
      diretorioDoProjeto: aplicacao.diretorioDoProjeto,
      barramento: aplicacao.barramento,
    })
    observarSessao(aplicacao.diretorioHome, sessao.id)
    aplicacao.criarContextoDeComando(sessao.id)
    const resultado = await aplicacao.loop.executar(pedido)
    await aplicacao.sessaoAtiva.registrarHistorico(sessao, resultado.historico)
    const textoFinal = recebeuStreaming ? trechos.join('') : resultado.respostaFinal
    if (!recebeuStreaming && textoFinal.length > 0) {
      opcoes.escreverSaida?.(`${textoFinal}\n`)
    }
    return { codigoDeSaida: 0, saida: `${textoFinal}\n` }
  } finally {
    cancelarInscricao()
    await descarregarSessoesObservadas()
    aplicacao.encerrar()
  }
}
