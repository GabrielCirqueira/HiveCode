import { estimarTokensDoPedido } from '@/aplicacao/contexto/estimarTokensDoHistorico'
import {
  type FuncaoDeEspera,
  tentarComEsperaDeCooldownCurto,
} from '@/aplicacao/pool/aguardarCooldownCurto'
import {
  ehErroDeCorpoEquivalenteEmTodos,
  extrairFalhasPublicas,
  montarErroDePoolEsgotado,
  notificarTrocaDeProvedor,
  type RegistroDeFalhaInterna,
} from '@/aplicacao/pool/analisarFalhasDoPedido'
import { COOLDOWN_ERRO_DE_PROVEDOR_EM_MS } from '@/aplicacao/pool/calcularEsperaAteReset'
import {
  compactarPedidoSobPressao,
  montarResumoDeEstado,
  obterEstadoAtualizadoDoProvedor,
  registrarTetoObservadoDeTokens,
  selecionarEntradasElegiveis,
} from '@/aplicacao/pool/filtrarElegiveisDoPool'
import { JanelaDeTokensPorMinuto } from '@/aplicacao/pool/JanelaDeTokensPorMinuto'
import { registrarSucessoDoPool } from '@/aplicacao/pool/registrarUsoDoPool'
import { tratarErroDeTentativaNoPool } from '@/aplicacao/pool/tratarErroDeTentativaNoPool'
import type { PedidoDeConversa, RespostaDeConversa } from '@/dominio/conversa/Conversa'
import type { FalhaDeTentativaDeProvedor } from '@/dominio/erros/NenhumProvedorDisponivel'
import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'
import type { ResumoDeEstadoDoProvedor } from '@/dominio/provedores/EstadoDoProvedor'
import type { BarramentoDeEventos } from '@/portas/observabilidade/BarramentoDeEventos'
import type { RegistradorDeLogs } from '@/portas/observabilidade/RegistradorDeLogs'
import type { ClienteDeProvedor } from '@/portas/provedores/ClienteDeProvedor'
import type { RegistradorDeUso } from '@/portas/provedores/RegistradorDeUso'
import type { RepositorioDeEstadoDosProvedores } from '@/portas/provedores/RepositorioDeEstadoDosProvedores'
import type { Relogio } from '@/portas/sistema/Relogio'

export const LIMITE_MAXIMO_DE_TENTATIVAS = 5

export type EntradaDeProvedorNoPool = {
  readonly configuracao: ConfiguracaoDeProvedor
  readonly cliente: ClienteDeProvedor
}

export type DependenciasDoPool = {
  readonly entradas: readonly EntradaDeProvedorNoPool[]
  readonly repositorioDeEstado: RepositorioDeEstadoDosProvedores
  readonly relogio: Relogio
  readonly barramentoDeEventos?: BarramentoDeEventos
  readonly registradorDeUso?: RegistradorDeUso
  readonly registradorDeLogs?: RegistradorDeLogs
  readonly limiteDeTentativas?: number
  readonly esperaErroDeProvedorEmMs?: number
  readonly aguardarMs?: FuncaoDeEspera
}

export class PoolDeProvedores implements ClienteDeProvedor {
  readonly id = 'pool-de-provedores'
  private readonly entradasOrdenadas: readonly EntradaDeProvedorNoPool[]
  private readonly limiteDeTentativas: number
  private readonly esperaErroDeProvedorEmMs: number
  private readonly janelaDeTokens = new JanelaDeTokensPorMinuto()
  private readonly tetosObservados = new Map<string, number>()

  constructor(private readonly dependencias: DependenciasDoPool) {
    this.entradasOrdenadas = [...dependencias.entradas].sort(
      (a, b) => a.configuracao.prioridade - b.configuracao.prioridade,
    )
    this.limiteDeTentativas = Math.max(
      1,
      dependencias.limiteDeTentativas ?? LIMITE_MAXIMO_DE_TENTATIVAS,
    )
    this.esperaErroDeProvedorEmMs =
      dependencias.esperaErroDeProvedorEmMs ?? COOLDOWN_ERRO_DE_PROVEDOR_EM_MS
  }

  async conversar(pedido: PedidoDeConversa): Promise<RespostaDeConversa> {
    return await this.executarPedido(pedido, false)
  }

  async listarEstados(): Promise<readonly ResumoDeEstadoDoProvedor[]> {
    const agora = this.dependencias.relogio.agoraEmMilissegundos()
    const repo = this.dependencias.repositorioDeEstado
    const resumos: ResumoDeEstadoDoProvedor[] = []
    for (const { configuracao } of this.entradasOrdenadas) {
      const estado = await obterEstadoAtualizadoDoProvedor(repo, configuracao.id, agora)
      const uso = this.janelaDeTokens.obterUsoAtual(configuracao.id, agora)
      resumos.push(montarResumoDeEstado(configuracao, estado, uso))
    }
    return resumos
  }

  private async executarPedido(
    pedido: PedidoDeConversa,
    jaCompactouSobPressao: boolean,
  ): Promise<RespostaDeConversa> {
    const tokensEstimados = estimarTokensDoPedido(pedido)
    const selecao = await selecionarEntradasElegiveis(this.entradasOrdenadas, {
      exigeFerramentas: (pedido.ferramentas?.length ?? 0) > 0,
      tokensEstimados,
      ...(pedido.preferenciaDeProvedorId !== undefined
        ? { preferenciaDeProvedorId: pedido.preferenciaDeProvedorId }
        : {}),
      agoraEmMs: this.dependencias.relogio.agoraEmMilissegundos(),
      repositorioDeEstado: this.dependencias.repositorioDeEstado,
      janelaDeTokens: this.janelaDeTokens,
      tetosObservados: this.tetosObservados,
    })
    if (selecao.todosPuladosPorTamanho && !jaCompactouSobPressao) {
      const compactado = await compactarPedidoSobPressao(
        this.entradasOrdenadas,
        pedido,
        this.tetosObservados,
      )
      if (compactado) {
        this.dependencias.barramentoDeEventos?.emitir({
          tipo: 'ErroOcorrido',
          mensagem: `Histórico compactado automaticamente para caber no limite de ${compactado.limiteUsado} tokens.`,
        })
        return await this.executarPedido(compactado.pedido, true)
      }
    }
    return await this.percorrerElegiveis(
      selecao.elegiveis,
      selecao.pulados,
      pedido,
      tokensEstimados,
    )
  }

  private async percorrerElegiveis(
    elegiveis: readonly EntradaDeProvedorNoPool[],
    pulados: readonly FalhaDeTentativaDeProvedor[],
    pedido: PedidoDeConversa,
    tokensEstimados: number,
  ): Promise<RespostaDeConversa> {
    const teto = Math.min(elegiveis.length, this.limiteDeTentativas)
    const falhas: RegistroDeFalhaInterna[] = []

    for (let tentativa = 0; tentativa < teto; tentativa++) {
      const entrada = elegiveis[tentativa]
      if (!entrada) break
      const ultimaFalha = falhas.at(-1)
      if (ultimaFalha !== undefined) {
        notificarTrocaDeProvedor(
          ultimaFalha,
          entrada.configuracao,
          this.dependencias.barramentoDeEventos,
          this.dependencias.registradorDeLogs,
        )
      }
      this.dependencias.barramentoDeEventos?.emitir({
        tipo: 'ProvedorEmUso',
        provedorId: entrada.configuracao.id,
        modelo: entrada.configuracao.modelo,
      })
      const resposta = await this.tentarEntrada(entrada, pedido, tokensEstimados, falhas)
      if (resposta) return resposta
      if (ehErroDeCorpoEquivalenteEmTodos(falhas)) throw falhas[0]?.erroOriginal
    }

    throw await montarErroDePoolEsgotado(
      this.entradasOrdenadas,
      this.dependencias.repositorioDeEstado,
      this.dependencias.relogio.agoraEmMilissegundos(),
      [...pulados, ...extrairFalhasPublicas(falhas)],
    )
  }

  private async tentarEntrada(
    entrada: EntradaDeProvedorNoPool,
    pedido: PedidoDeConversa,
    tokensEstimados: number,
    falhas: RegistroDeFalhaInterna[],
  ): Promise<RespostaDeConversa | undefined> {
    const deps = this.dependencias
    const resultado = await tentarComEsperaDeCooldownCurto({
      provedorId: entrada.configuracao.id,
      repositorioDeEstado: deps.repositorioDeEstado,
      ...(deps.aguardarMs ? { aguardarMs: deps.aguardarMs } : {}),
      ...(pedido.sinalDeCancelamento ? { sinal: pedido.sinalDeCancelamento } : {}),
      tentar: async () =>
        registrarSucessoDoPool({
          configuracao: entrada.configuracao,
          resposta: await entrada.cliente.conversar(pedido),
          tokensEstimados,
          janelaDeTokens: this.janelaDeTokens,
          relogio: deps.relogio,
          ...(deps.registradorDeUso ? { registrador: deps.registradorDeUso } : {}),
        }),
      tratarErro: (erro) =>
        tratarErroDeTentativaNoPool({
          configuracao: entrada.configuracao,
          erro,
          esperaErroDeProvedorEmMs: this.esperaErroDeProvedorEmMs,
          repositorioDeEstado: deps.repositorioDeEstado,
          relogio: deps.relogio,
          ...(deps.barramentoDeEventos ? { barramentoDeEventos: deps.barramentoDeEventos } : {}),
          ...(deps.registradorDeUso ? { registradorDeUso: deps.registradorDeUso } : {}),
          ...(pedido.sinalDeCancelamento
            ? { sinalDeCancelamento: pedido.sinalDeCancelamento }
            : {}),
        }),
    })
    if (resultado.sucesso) return resultado.valor
    if (resultado.falha.motivoDeTroca === 'tokens_excedidos') {
      registrarTetoObservadoDeTokens(this.tetosObservados, entrada.configuracao.id, tokensEstimados)
    }
    falhas.push(resultado.falha)
    return undefined
  }
}
