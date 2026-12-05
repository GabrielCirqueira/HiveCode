import { estimarTokensDoPedido } from '@/aplicacao/contexto/estimarTokensDoHistorico'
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
  selecionarEntradasElegiveis,
} from '@/aplicacao/pool/filtrarElegiveisDoPool'
import { JanelaDeTokensPorMinuto } from '@/aplicacao/pool/JanelaDeTokensPorMinuto'
import { registrarUsoDoPool } from '@/aplicacao/pool/registrarUsoDoPool'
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
}

export class PoolDeProvedores implements ClienteDeProvedor {
  readonly id = 'pool-de-provedores'
  private readonly entradasOrdenadas: readonly EntradaDeProvedorNoPool[]
  private readonly limiteDeTentativas: number
  private readonly esperaErroDeProvedorEmMs: number
  private readonly janelaDeTokens = new JanelaDeTokensPorMinuto()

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
    const agoraEmMs = this.dependencias.relogio.agoraEmMilissegundos()
    const resumos: ResumoDeEstadoDoProvedor[] = []
    for (const entrada of this.entradasOrdenadas) {
      const estado = await obterEstadoAtualizadoDoProvedor(
        this.dependencias.repositorioDeEstado,
        entrada.configuracao.id,
        agoraEmMs,
      )
      resumos.push(
        montarResumoDeEstado(
          entrada.configuracao,
          estado,
          this.janelaDeTokens.obterUsoAtual(entrada.configuracao.id, agoraEmMs),
        ),
      )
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
    })
    if (selecao.todosPuladosPorTamanho && !jaCompactouSobPressao) {
      const compactado = await compactarPedidoSobPressao(this.entradasOrdenadas, pedido)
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
      if (!entrada) {
        break
      }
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
      if (resposta) {
        return resposta
      }
      if (ehErroDeCorpoEquivalenteEmTodos(falhas)) {
        throw falhas[0]?.erroOriginal
      }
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
    try {
      const resposta = await entrada.cliente.conversar(pedido)
      const comProvedor: RespostaDeConversa =
        resposta.provedorId !== undefined
          ? resposta
          : { ...resposta, provedorId: entrada.configuracao.id }
      const tokensUsados = comProvedor.uso
        ? comProvedor.uso.entrada + comProvedor.uso.saida
        : tokensEstimados
      const { relogio, registradorDeUso } = this.dependencias
      this.janelaDeTokens.registrar(
        entrada.configuracao.id,
        tokensUsados,
        relogio.agoraEmMilissegundos(),
      )
      await registrarUsoDoPool(registradorDeUso, relogio, {
        configuracao: entrada.configuracao,
        resultado: 'ok',
        resposta: comProvedor,
      })
      return comProvedor
    } catch (erro) {
      const { repositorioDeEstado, relogio, barramentoDeEventos, registradorDeUso } =
        this.dependencias
      const registro = await tratarErroDeTentativaNoPool({
        configuracao: entrada.configuracao,
        erro,
        esperaErroDeProvedorEmMs: this.esperaErroDeProvedorEmMs,
        repositorioDeEstado,
        relogio,
        ...(barramentoDeEventos ? { barramentoDeEventos } : {}),
        ...(registradorDeUso ? { registradorDeUso } : {}),
      })
      falhas.push(registro)
      return undefined
    }
  }
}
