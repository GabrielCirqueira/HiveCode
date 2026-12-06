import {
  anexarRespostaDoAssistenteNoHistorico,
  criarEstadoDaExecucaoDoLoop,
  type EstadoDaExecucaoDoLoop,
  executarLoteDeChamadas,
  finalizarOuRepetirAposVerificacao,
  montarResultadoDoLoop,
} from '@/aplicacao/agente/executarLoteDeChamadas'
import { expandirArquivos } from '@/aplicacao/agente/expandirArquivos'
import type { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
import type { CompactadorDeHistorico } from '@/aplicacao/contexto/CompactadorDeHistorico'
import type { AvaliadorDePermissao } from '@/aplicacao/permissoes/AvaliadorDePermissao'
import type { VerificadorDeProjeto } from '@/aplicacao/verificacao/VerificadorDeProjeto'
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
  readonly aoAtingirLimiteDePassos?: (
    passosExecutados: number,
    limiteAtual: number,
  ) => Promise<number | undefined>
}

export type OpcoesDeExecucaoDoLoop = {
  readonly historicoAnterior?: readonly Mensagem[]
  readonly sinalDeCancelamento?: AbortSignal
  readonly preferenciaDeProvedorId?: string
  readonly limiteDePassos?: number
  readonly aoAtualizarHistorico?: (mensagens: readonly Mensagem[]) => void
}

export type ResultadoDoLoop = ReturnType<typeof montarResultadoDoLoop>

type ContextoDoPasso = {
  readonly resposta: RespostaDeConversa
  readonly passo: number
  readonly historico: Mensagem[]
  readonly contexto: ContextoDeExecucao
  readonly segredos: readonly string[]
  readonly estado: EstadoDaExecucaoDoLoop
  readonly provedor?: string
  readonly aoAtualizarHistorico?: (mensagens: readonly Mensagem[]) => void
}

export class LoopDoAgente {
  private readonly limiteDePassos: number

  constructor(private readonly dependencias: DependenciasDoLoop) {
    this.limiteDePassos = Math.max(1, dependencias.limiteDePassos ?? LIMITE_DE_PASSOS)
  }

  async executar(entrada: string, opcoes: OpcoesDeExecucaoDoLoop = {}): Promise<ResultadoDoLoop> {
    const segredos = this.dependencias.resolvedorDeChaves?.listarSegredosConhecidos() ?? []
    const historico = await this.prepararHistorico(entrada, opcoes.historicoAnterior, segredos)
    opcoes.aoAtualizarHistorico?.([...historico])
    const contexto = this.criarContextoDeExecucao(opcoes.sinalDeCancelamento)
    const estado = criarEstadoDaExecucaoDoLoop()
    let provedor = opcoes.preferenciaDeProvedorId
    let limiteEfetivo = Math.min(100, Math.max(1, opcoes.limiteDePassos ?? this.limiteDePassos))

    for (let passo = 0; passo < limiteEfetivo; passo++) {
      const resposta = await this.pedirResposta(
        historico,
        segredos,
        opcoes.sinalDeCancelamento,
        provedor,
      )
      provedor = resposta.provedorId ?? provedor
      anexarRespostaDoAssistenteNoHistorico(historico, resposta)
      opcoes.aoAtualizarHistorico?.([...historico])
      const concluido = await this.processarRespostaDoPasso({
        resposta,
        passo,
        historico,
        contexto,
        segredos,
        estado,
        ...(provedor !== undefined ? { provedor } : {}),
        ...(opcoes.aoAtualizarHistorico
          ? { aoAtualizarHistorico: opcoes.aoAtualizarHistorico }
          : {}),
      })
      if (concluido !== undefined) return concluido
      limiteEfetivo = await this.estenderLimiteSeNecessario(passo + 1, limiteEfetivo)
    }

    throw LimiteDePassosExcedido.criar(limiteEfetivo)
  }

  private async estenderLimiteSeNecessario(passoAtual: number, limite: number): Promise<number> {
    if (passoAtual < limite || limite >= 100 || !this.dependencias.aoAtingirLimiteDePassos) {
      return limite
    }
    const extras = await this.dependencias.aoAtingirLimiteDePassos(passoAtual, limite)
    return extras && extras > 0 ? Math.min(100, limite + extras) : limite
  }

  private criarContextoDeExecucao(sinalDeCancelamento?: AbortSignal): ContextoDeExecucao {
    return sinalDeCancelamento === undefined
      ? { raizDoProjeto: this.dependencias.raizDoProjeto }
      : { raizDoProjeto: this.dependencias.raizDoProjeto, sinalDeCancelamento }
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
      ...(ctx.aoAtualizarHistorico ? { aoAtualizarHistorico: ctx.aoAtualizarHistorico } : {}),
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
    const { verificadorDeProjeto, barramentoDeEventos } = this.dependencias
    const decisao = await finalizarOuRepetirAposVerificacao({
      ...(verificadorDeProjeto ? { verificador: verificadorDeProjeto } : {}),
      ...(barramentoDeEventos ? { barramento: barramentoDeEventos } : {}),
      historico: ctx.historico,
      contexto: ctx.contexto,
      estado: ctx.estado,
      textoOriginal: ctx.resposta.texto,
    })
    if (decisao.continuar) return undefined
    return montarResultadoDoLoop(decisao.textoFinal, ctx.passo + 1, ctx.historico, {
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
    const expandida = this.dependencias.sistemaDeArquivos
      ? await expandirArquivos(entrada, {
          sistemaDeArquivos: this.dependencias.sistemaDeArquivos,
          segredos,
        })
      : entrada
    mensagens.push({ papel: 'usuario', conteudo: ocultarSegredos(expandida, segredos) })
    return mensagens
  }

  private async pedirResposta(
    historico: readonly Mensagem[],
    segredos: readonly string[],
    sinalDeCancelamento?: AbortSignal,
    preferenciaDeProvedorId?: string,
  ): Promise<RespostaDeConversa> {
    const definicoes = this.dependencias.registroDeFerramentas.listarDefinicoes()
    const mensagens = this.dependencias.compactadorDeHistorico
      ? (await this.dependencias.compactadorDeHistorico.compactar(historico)).mensagens
      : [...historico]
    const barramento = this.dependencias.barramentoDeEventos
    const base: PedidoDeConversa = {
      mensagens,
      ...(definicoes.length > 0 ? { ferramentas: definicoes } : {}),
      ...(sinalDeCancelamento !== undefined ? { sinalDeCancelamento } : {}),
      ...(preferenciaDeProvedorId !== undefined ? { preferenciaDeProvedorId } : {}),
      ...(barramento
        ? {
            aoReceberTrecho: (t: string) =>
              barramento.emitir({ tipo: 'TextoRecebido', trecho: ocultarSegredos(t, segredos) }),
          }
        : {}),
    }
    return await this.dependencias.cliente.conversar(base)
  }
}
