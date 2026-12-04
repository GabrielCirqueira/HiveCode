import { executarChamadaDeFerramenta } from '@/aplicacao/agente/executarChamadaDeFerramenta'
import type { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
import type { AvaliadorDePermissao } from '@/aplicacao/permissoes/AvaliadorDePermissao'
import type { PedidoDeConversa, RespostaDeConversa } from '@/dominio/conversa/Conversa'
import type { Mensagem } from '@/dominio/conversa/Mensagem'
import { LimiteDePassosExcedido } from '@/dominio/erros/LimiteDePassosExcedido'
import type { ContextoDeExecucao } from '@/dominio/ferramentas/ContextoDeExecucao'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import type { BarramentoDeEventos } from '@/portas/observabilidade/BarramentoDeEventos'
import type { ClienteDeProvedor } from '@/portas/provedores/ClienteDeProvedor'
import type { ResolvedorDeChaves } from '@/portas/provedores/ResolvedorDeChaves'

export const LIMITE_DE_PASSOS = 20

export type DependenciasDoLoop = {
  readonly cliente: ClienteDeProvedor
  readonly registroDeFerramentas: RegistroDeFerramentas
  readonly raizDoProjeto: string
  readonly promptDeSistema?: string
  readonly avaliadorDePermissao?: AvaliadorDePermissao
  readonly barramentoDeEventos?: BarramentoDeEventos
  readonly resolvedorDeChaves?: ResolvedorDeChaves
  readonly limiteDePassos?: number
}

export type OpcoesDeExecucaoDoLoop = {
  readonly historicoAnterior?: readonly Mensagem[]
  readonly sinalDeCancelamento?: AbortSignal
}

export type ResultadoDoLoop = {
  readonly respostaFinal: string
  readonly passosExecutados: number
  readonly historico: readonly Mensagem[]
}

export class LoopDoAgente {
  private readonly limiteDePassos: number

  constructor(private readonly dependencias: DependenciasDoLoop) {
    this.limiteDePassos = Math.max(1, dependencias.limiteDePassos ?? LIMITE_DE_PASSOS)
  }

  async executar(entrada: string, opcoes: OpcoesDeExecucaoDoLoop = {}): Promise<ResultadoDoLoop> {
    const segredos = this.dependencias.resolvedorDeChaves?.listarSegredosConhecidos() ?? []
    const historico = this.prepararHistorico(entrada, opcoes.historicoAnterior, segredos)
    const contextoDeExecucao = this.criarContextoDeExecucao(opcoes.sinalDeCancelamento)

    for (let passo = 0; passo < this.limiteDePassos; passo++) {
      const resposta = await this.pedirResposta(historico, segredos, opcoes.sinalDeCancelamento)
      this.anexarRespostaDoAssistente(historico, resposta)
      if (resposta.chamadas.length === 0) {
        return {
          respostaFinal: resposta.texto,
          passosExecutados: passo + 1,
          historico: [...historico],
        }
      }
      await this.executarChamadas(resposta, historico, contextoDeExecucao, segredos)
    }

    throw LimiteDePassosExcedido.criar(this.limiteDePassos)
  }

  private prepararHistorico(
    entrada: string,
    historicoAnterior: readonly Mensagem[] | undefined,
    segredos: readonly string[],
  ): Mensagem[] {
    const mensagens: Mensagem[] = historicoAnterior ? [...historicoAnterior] : []
    const jaTemSistema = mensagens.some((mensagem) => mensagem.papel === 'sistema')
    if (!jaTemSistema && this.dependencias.promptDeSistema) {
      mensagens.unshift({ papel: 'sistema', conteudo: this.dependencias.promptDeSistema })
    }
    mensagens.push({ papel: 'usuario', conteudo: ocultarSegredos(entrada, segredos) })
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
  ): Promise<RespostaDeConversa> {
    const definicoes = this.dependencias.registroDeFerramentas.listarDefinicoes()
    const base: PedidoDeConversa = {
      mensagens: [...historico],
      ...(definicoes.length > 0 ? { ferramentas: definicoes } : {}),
      ...(sinalDeCancelamento !== undefined ? { sinalDeCancelamento } : {}),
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
    if (resposta.chamadas.length === 0) {
      historico.push({ papel: 'assistente', conteudo: resposta.texto })
      return
    }
    historico.push({
      papel: 'assistente',
      conteudo: resposta.texto,
      chamadasDeFerramenta: resposta.chamadas,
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
