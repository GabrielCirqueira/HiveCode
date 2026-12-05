import { executarChamadaDeFerramenta } from '@/aplicacao/agente/executarChamadaDeFerramenta'
import { expandirArquivos } from '@/aplicacao/agente/expandirArquivos'
import type { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
import type { CompactadorDeHistorico } from '@/aplicacao/contexto/CompactadorDeHistorico'
import type { AvaliadorDePermissao } from '@/aplicacao/permissoes/AvaliadorDePermissao'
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
}

export class LoopDoAgente {
  private readonly limiteDePassos: number

  constructor(private readonly dependencias: DependenciasDoLoop) {
    this.limiteDePassos = Math.max(1, dependencias.limiteDePassos ?? LIMITE_DE_PASSOS)
  }

  async executar(entrada: string, opcoes: OpcoesDeExecucaoDoLoop = {}): Promise<ResultadoDoLoop> {
    const segredos = this.dependencias.resolvedorDeChaves?.listarSegredosConhecidos() ?? []
    const historico = await this.prepararHistorico(entrada, opcoes.historicoAnterior, segredos)
    const contextoDeExecucao = this.criarContextoDeExecucao(opcoes.sinalDeCancelamento)

    let provedorDaTarefa = opcoes.preferenciaDeProvedorId

    for (let passo = 0; passo < this.limiteDePassos; passo++) {
      const resposta = await this.pedirResposta(
        historico,
        segredos,
        opcoes.sinalDeCancelamento,
        provedorDaTarefa,
      )
      if (resposta.provedorId !== undefined) {
        provedorDaTarefa = resposta.provedorId
      }
      this.anexarRespostaDoAssistente(historico, resposta)
      if (resposta.chamadas.length === 0) {
        return {
          respostaFinal: resposta.texto,
          passosExecutados: passo + 1,
          historico: [...historico],
          ...(provedorDaTarefa !== undefined ? { ultimoProvedorId: provedorDaTarefa } : {}),
        }
      }
      await this.executarChamadas(resposta, historico, contextoDeExecucao, segredos)
    }

    throw LimiteDePassosExcedido.criar(this.limiteDePassos)
  }

  private async prepararHistorico(
    entrada: string,
    historicoAnterior: readonly Mensagem[] | undefined,
    segredos: readonly string[],
  ): Promise<Mensagem[]> {
    const mensagens: Mensagem[] = historicoAnterior ? [...historicoAnterior] : []
    const jaTemSistema = mensagens.some((mensagem) => mensagem.papel === 'sistema')
    if (!jaTemSistema && this.dependencias.promptDeSistema) {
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
    if (sinalDeCancelamento === undefined) {
      return { raizDoProjeto: this.dependencias.raizDoProjeto }
    }
    return {
      raizDoProjeto: this.dependencias.raizDoProjeto,
      sinalDeCancelamento,
    }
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
    if (resposta.chamadas.length === 0) {
      historico.push({ papel: 'assistente', conteudo: resposta.texto, ...origem })
      return
    }
    historico.push({
      papel: 'assistente',
      conteudo: resposta.texto,
      chamadasDeFerramenta: resposta.chamadas,
      ...origem,
    })
  }

  private async executarChamadas(
    resposta: RespostaDeConversa,
    historico: Mensagem[],
    contextoDeExecucao: ContextoDeExecucao,
    segredos: readonly string[],
  ): Promise<void> {
    for (const chamada of resposta.chamadas) {
      const mensagemDeResultado = await executarChamadaDeFerramenta({
        chamada,
        registro: this.dependencias.registroDeFerramentas,
        contextoDeExecucao,
        avaliadorDePermissao: this.dependencias.avaliadorDePermissao,
        barramentoDeEventos: this.dependencias.barramentoDeEventos,
        segredos,
      })
      historico.push(mensagemDeResultado)
    }
  }
}
