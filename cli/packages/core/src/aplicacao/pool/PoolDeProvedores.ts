import { estimarTokensDoPedido } from '@/aplicacao/contexto/estimarTokensDoHistorico'
import {
  ehErroDeCorpoEquivalenteEmTodos,
  extrairFalhasPublicas,
  montarErroDePoolEsgotado,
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
  readonly limiteDeTentativas?: number
  readonly esperaErroDeProvedorEmMs?: number
}

export class PoolDeProvedores implements ClienteDeProvedor {
  readonly id = 'pool-de-provedores'
  private readonly entradasOrdenadas: readonly EntradaDeProvedorNoPool[]
  private readonly repositorioDeEstado: RepositorioDeEstadoDosProvedores
  private readonly relogio: Relogio
  private readonly barramentoDeEventos: BarramentoDeEventos | undefined
  private readonly registradorDeUso: RegistradorDeUso | undefined
  private readonly limiteDeTentativas: number
  private readonly esperaErroDeProvedorEmMs: number
  private readonly janelaDeTokens = new JanelaDeTokensPorMinuto()

  constructor(dependencias: DependenciasDoPool) {
    this.entradasOrdenadas = [...dependencias.entradas].sort(
      (a, b) => a.configuracao.prioridade - b.configuracao.prioridade,
    )
    this.repositorioDeEstado = dependencias.repositorioDeEstado
    this.relogio = dependencias.relogio
    this.barramentoDeEventos = dependencias.barramentoDeEventos
    this.registradorDeUso = dependencias.registradorDeUso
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
    const agoraEmMs = this.relogio.agoraEmMilissegundos()
    const resumos: ResumoDeEstadoDoProvedor[] = []
    for (const entrada of this.entradasOrdenadas) {
      const estado = await obterEstadoAtualizadoDoProvedor(
        this.repositorioDeEstado,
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
    const exigeFerramentas = (pedido.ferramentas?.length ?? 0) > 0
    const tokensEstimados = estimarTokensDoPedido(pedido)
    const selecao = await selecionarEntradasElegiveis(this.entradasOrdenadas, {
      exigeFerramentas,
      tokensEstimados,
      ...(pedido.preferenciaDeProvedorId !== undefined
        ? { preferenciaDeProvedorId: pedido.preferenciaDeProvedorId }
        : {}),
      agoraEmMs: this.relogio.agoraEmMilissegundos(),
      repositorioDeEstado: this.repositorioDeEstado,
      janelaDeTokens: this.janelaDeTokens,
    })
    if (selecao.todosPuladosPorTamanho && !jaCompactouSobPressao) {
      const compactado = await compactarPedidoSobPressao(this.entradasOrdenadas, pedido)
      if (compactado) {
        this.barramentoDeEventos?.emitir({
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
    let provedorAnteriorId: string | undefined

    for (let tentativa = 0; tentativa < teto; tentativa++) {
      const entrada = elegiveis[tentativa]
      if (!entrada) {
        break
      }
      if (provedorAnteriorId !== undefined) {
        this.barramentoDeEventos?.emitir({ tipo: 'RespostaReiniciada' })
        this.barramentoDeEventos?.emitir({
          tipo: 'ProvedorTrocado',
          de: provedorAnteriorId,
          para: entrada.configuracao.id,
        })
      }
      const resposta = await this.tentarEntrada(entrada, pedido, tokensEstimados, falhas)
      if (resposta) {
        return resposta
      }
      if (ehErroDeCorpoEquivalenteEmTodos(falhas)) {
        throw falhas[0]?.erroOriginal
      }
      provedorAnteriorId = entrada.configuracao.id
    }

    throw await montarErroDePoolEsgotado(
      this.entradasOrdenadas,
      this.repositorioDeEstado,
      this.relogio.agoraEmMilissegundos(),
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
      this.janelaDeTokens.registrar(
        entrada.configuracao.id,
        tokensUsados,
        this.relogio.agoraEmMilissegundos(),
      )
      await registrarUsoDoPool(this.registradorDeUso, this.relogio, {
        configuracao: entrada.configuracao,
        resultado: 'ok',
        resposta: comProvedor,
      })
      return comProvedor
    } catch (erro) {
      const registro = await tratarErroDeTentativaNoPool({
        configuracao: entrada.configuracao,
        erro,
        esperaErroDeProvedorEmMs: this.esperaErroDeProvedorEmMs,
        repositorioDeEstado: this.repositorioDeEstado,
        relogio: this.relogio,
        ...(this.barramentoDeEventos ? { barramentoDeEventos: this.barramentoDeEventos } : {}),
        ...(this.registradorDeUso ? { registradorDeUso: this.registradorDeUso } : {}),
      })
      falhas.push(registro)
      return undefined
    }
  }
}
