import {
  criarEstadoDaExecucaoDoLoop,
  type EstadoDaExecucaoDoLoop,
  executarLoteDeChamadas,
  montarResultadoDoLoop,
  verificarAposEdicaoSeNecessario,
} from '@/aplicacao/agente/executarLoteDeChamadas'
import { expandirArquivos } from '@/aplicacao/agente/expandirArquivos'
import type { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
import type { CompactadorDeHistorico } from '@/aplicacao/contexto/CompactadorDeHistorico'
import type { AvaliadorDePermissao } from '@/aplicacao/permissoes/AvaliadorDePermissao'
import type {
  ResultadoDaVerificacao,
  VerificadorDeProjeto,
} from '@/aplicacao/verificacao/VerificadorDeProjeto'
import type { PedidoDeConversa, RespostaDeConversa } from '@/dominio/conversa/Conversa'
import type { Mensagem } from '@/dominio/conversa/Mensagem'
import { LimiteDePassosExcedido } from '@/dominio/erros/LimiteDePassosExcedido'
import type { ContextoDeExecucao } from '@/dominio/ferramentas/ContextoDeExecucao'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import type { BarramentoDeEventos } from '@/portas/observabilidade/BarramentoDeEventos'
import type { ClienteDeProvedor } from '@/portas/provedores/ClienteDeProvedor'
import type { ResolvedorDeChaves } from '@/portas/provedores/ResolvedorDeChaves'
import type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

export const LIMITE_DE_PASSOS = 20

export type DependenciasDoLoop = {
  readonly cliente: ClienteDeProvedor
  readonly registroDeFerramentas: RegistroDeFerramentas
  readonly raizDoProjeto: string
  readonly promptDeSistema?: string
  readonly avaliadorDePermissao?: AvaliadorDePermissao
  readonly barramentoDeEventos?: BarramentoDeEventos
  readonly resolvedorDeChaves?: ResolvedorDeChaves
  readonly sistemaDeArquivos?: SistemaDeArquivos
  readonly compactadorDeHistorico?: CompactadorDeHistorico
  readonly verificadorDeProjeto?: VerificadorDeProjeto
  readonly limiteDePassos?: number
}

export type OpcoesDeExecucaoDoLoop = {
  readonly historicoAnterior?: readonly Mensagem[]
  readonly sinalDeCancelamento?: AbortSignal
  readonly preferenciaDeProvedorId?: string
}

export type ResultadoDoLoop = {
  readonly respostaFinal: string
  readonly passosExecutados: number
  readonly historico: readonly Mensagem[]
  readonly ultimoProvedorId?: string
  readonly resultadoDaVerificacao?: ResultadoDaVerificacao
}

type ContextoDoPasso = {
  readonly resposta: RespostaDeConversa
  readonly passo: number
  readonly historico: Mensagem[]
  readonly contexto: ContextoDeExecucao
  readonly segredos: readonly string[]
  readonly estado: EstadoDaExecucaoDoLoop
  readonly provedor?: string
}

export class LoopDoAgente {
  private readonly limiteDePassos: number

  constructor(private readonly dependencias: DependenciasDoLoop) {
    this.limiteDePassos = Math.max(1, dependencias.limiteDePassos ?? LIMITE_DE_PASSOS)
  }

  async executar(entrada: string, opcoes: OpcoesDeExecucaoDoLoop = {}): Promise<ResultadoDoLoop> {
    const segredos = this.dependencias.resolvedorDeChaves?.listarSegredosConhecidos() ?? []
    const historico = await this.prepararHistorico(entrada, opcoes.historicoAnterior, segredos)
    const contexto = this.criarContextoDeExecucao(opcoes.sinalDeCancelamento)
    const estado = criarEstadoDaExecucaoDoLoop()
    let provedor = opcoes.preferenciaDeProvedorId

    for (let passo = 0; passo < this.limiteDePassos; passo++) {
      const resposta = await this.pedirResposta(
        historico,
        segredos,
        opcoes.sinalDeCancelamento,
        provedor,
      )
      provedor = resposta.provedorId ?? provedor
      this.anexarRespostaDoAssistente(historico, resposta)
      const concluido = await this.processarRespostaDoPasso({
        resposta,
        passo,
        historico,
        contexto,
        segredos,
        estado,
        ...(provedor !== undefined ? { provedor } : {}),
      })
      if (concluido !== undefined) {
        return concluido
      }
    }

    throw LimiteDePassosExcedido.criar(this.limiteDePassos)
  }

  private async processarRespostaDoPasso(
    ctx: ContextoDoPasso,
  ): Promise<ResultadoDoLoop | undefined> {
    if (ctx.resposta.chamadas.length === 0) {
      return await this.concluirOuCorrigirAposVerificacao(ctx)
    }
    const { avaliadorDePermissao, barramentoDeEventos, registroDeFerramentas } = this.dependencias
    const parada = await executarLoteDeChamadas({
      chamadas: ctx.resposta.chamadas,
      historico: ctx.historico,
      registro: registroDeFerramentas,
      contextoDeExecucao: ctx.contexto,
      ...(avaliadorDePermissao ? { avaliadorDePermissao } : {}),
      ...(barramentoDeEventos ? { barramentoDeEventos } : {}),
      segredos: ctx.segredos,
      estado: ctx.estado,
    })
    if (parada !== undefined && ctx.passo > 0) {
      barramentoDeEventos?.emitir({ tipo: 'ErroOcorrido', mensagem: parada })
      return montarResultadoDoLoop(parada, ctx.passo + 1, ctx.historico, {
        ...(ctx.provedor !== undefined ? { provedorId: ctx.provedor } : {}),
      })
    }
    return undefined
  }

  private async concluirOuCorrigirAposVerificacao(
    ctx: ContextoDoPasso,
  ): Promise<ResultadoDoLoop | undefined> {
    const continuar = await verificarAposEdicaoSeNecessario(
      this.dependencias.verificadorDeProjeto,
      ctx.historico,
      ctx.contexto,
      ctx.estado,
    )
    if (continuar) {
      return undefined
    }
    return montarResultadoDoLoop(ctx.resposta.texto, ctx.passo + 1, ctx.historico, {
      ...(ctx.provedor !== undefined ? { provedorId: ctx.provedor } : {}),
      ...(ctx.estado.ultimaVerificacao ? { verificacao: ctx.estado.ultimaVerificacao } : {}),
    })
  }

  private async prepararHistorico(
    entrada: string,
    historicoAnterior: readonly Mensagem[] | undefined,
    segredos: readonly string[],
  ): Promise<Mensagem[]> {
    const mensagens: Mensagem[] = historicoAnterior ? [...historicoAnterior] : []
    if (!mensagens.some((m) => m.papel === 'sistema') && this.dependencias.promptDeSistema) {
      mensagens.unshift({ papel: 'sistema', conteudo: this.dependencias.promptDeSistema })
    }
    const entradaExpandida = this.dependencias.sistemaDeArquivos
      ? await expandirArquivos(entrada, {
          sistemaDeArquivos: this.dependencias.sistemaDeArquivos,
          segredos,
        })
      : entrada
    mensagens.push({ papel: 'usuario', conteudo: ocultarSegredos(entradaExpandida, segredos) })
    return mensagens
  }

  private criarContextoDeExecucao(sinalDeCancelamento?: AbortSignal): ContextoDeExecucao {
    return sinalDeCancelamento === undefined
      ? { raizDoProjeto: this.dependencias.raizDoProjeto }
      : { raizDoProjeto: this.dependencias.raizDoProjeto, sinalDeCancelamento }
  }

  private async pedirResposta(
    historico: readonly Mensagem[],
    segredos: readonly string[],
    sinalDeCancelamento?: AbortSignal,
    preferenciaDeProvedorId?: string,
  ): Promise<RespostaDeConversa> {
    const definicoes = this.dependencias.registroDeFerramentas.listarDefinicoes()
    const mensagensParaEnvio = this.dependencias.compactadorDeHistorico
      ? (await this.dependencias.compactadorDeHistorico.compactar(historico)).mensagens
      : [...historico]
    const base: PedidoDeConversa = {
      mensagens: mensagensParaEnvio,
      ...(definicoes.length > 0 ? { ferramentas: definicoes } : {}),
      ...(sinalDeCancelamento !== undefined ? { sinalDeCancelamento } : {}),
      ...(preferenciaDeProvedorId !== undefined ? { preferenciaDeProvedorId } : {}),
      ...(this.dependencias.barramentoDeEventos
        ? {
            aoReceberTrecho: (trecho: string) => {
              this.dependencias.barramentoDeEventos?.emitir({
                tipo: 'TextoRecebido',
                trecho: ocultarSegredos(trecho, segredos),
              })
            },
          }
        : {}),
    }
    return await this.dependencias.cliente.conversar(base)
  }

  private anexarRespostaDoAssistente(historico: Mensagem[], resposta: RespostaDeConversa): void {
    const origem = resposta.provedorId !== undefined ? { provedorId: resposta.provedorId } : {}
    historico.push({
      papel: 'assistente',
      conteudo: resposta.texto,
      ...(resposta.chamadas.length > 0 ? { chamadasDeFerramenta: resposta.chamadas } : {}),
      ...origem,
    })
  }
}
