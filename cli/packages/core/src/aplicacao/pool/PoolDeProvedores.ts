import {
  ehErroDeCorpoEquivalenteEmTodos,
  extrairFalhasPublicas,
  type RegistroDeFalhaInterna,
} from '@/aplicacao/pool/analisarFalhasDoPedido'
import {
  COOLDOWN_ERRO_DE_PROVEDOR_EM_MS,
  ehEsperaExpirada,
  encontrarProximoResetMaisCedo,
} from '@/aplicacao/pool/calcularEsperaAteReset'
import { registrarUsoDoPool } from '@/aplicacao/pool/registrarUsoDoPool'
import { tratarErroDeTentativaNoPool } from '@/aplicacao/pool/tratarErroDeTentativaNoPool'
import type { PedidoDeConversa, RespostaDeConversa } from '@/dominio/conversa/Conversa'
import {
  type FalhaDeTentativaDeProvedor,
  NenhumProvedorDisponivel,
} from '@/dominio/erros/NenhumProvedorDisponivel'
import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'
import type {
  EstadoDoProvedor,
  ResumoDeEstadoDoProvedor,
} from '@/dominio/provedores/EstadoDoProvedor'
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

const ESTADO_DISPONIVEL: EstadoDoProvedor = { situacao: 'disponivel' }

export class PoolDeProvedores implements ClienteDeProvedor {
  readonly id = 'pool-de-provedores'
  private readonly entradasOrdenadas: readonly EntradaDeProvedorNoPool[]
  private readonly repositorioDeEstado: RepositorioDeEstadoDosProvedores
  private readonly relogio: Relogio
  private readonly barramentoDeEventos: BarramentoDeEventos | undefined
  private readonly registradorDeUso: RegistradorDeUso | undefined
  private readonly limiteDeTentativas: number
  private readonly esperaErroDeProvedorEmMs: number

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
    const exigeFerramentas = (pedido.ferramentas?.length ?? 0) > 0
    const { elegiveis, pulados } = await this.selecionarElegiveis(exigeFerramentas)
    const teto = Math.min(elegiveis.length, this.limiteDeTentativas)
    const falhas: RegistroDeFalhaInterna[] = []
    let provedorAnteriorId: string | undefined

    for (let tentativa = 0; tentativa < teto; tentativa++) {
      const entrada = elegiveis[tentativa]
      if (!entrada) {
        break
      }
      if (provedorAnteriorId !== undefined) {
        this.emitirTrocaDeProvedor(provedorAnteriorId, entrada.configuracao.id)
      }
      const resposta = await this.tentarEntrada(entrada, pedido, falhas)
      if (resposta) {
        return resposta
      }
      if (ehErroDeCorpoEquivalenteEmTodos(falhas)) {
        throw falhas[0]?.erroOriginal
      }
      provedorAnteriorId = entrada.configuracao.id
    }

    throw await this.criarErroDePoolEsgotado([...pulados, ...extrairFalhasPublicas(falhas)])
  }

  async listarEstados(): Promise<readonly ResumoDeEstadoDoProvedor[]> {
    const agoraEmMs = this.relogio.agoraEmMilissegundos()
    const resumos: ResumoDeEstadoDoProvedor[] = []
    for (const entrada of this.entradasOrdenadas) {
      const estado = await this.obterEstadoAtualizado(entrada.configuracao.id, agoraEmMs)
      resumos.push({
        provedorId: entrada.configuracao.id,
        modelo: entrada.configuracao.modelo,
        prioridade: entrada.configuracao.prioridade,
        ligado: entrada.configuracao.ligado,
        estado,
      })
    }
    return resumos
  }

  private emitirTrocaDeProvedor(anteriorId: string, proximoId: string): void {
    this.barramentoDeEventos?.emitir({ tipo: 'RespostaReiniciada' })
    this.barramentoDeEventos?.emitir({
      tipo: 'ProvedorTrocado',
      de: anteriorId,
      para: proximoId,
    })
  }

  private async selecionarElegiveis(exigeFerramentas: boolean): Promise<{
    readonly elegiveis: readonly EntradaDeProvedorNoPool[]
    readonly pulados: readonly FalhaDeTentativaDeProvedor[]
  }> {
    const agoraEmMs = this.relogio.agoraEmMilissegundos()
    const elegiveis: EntradaDeProvedorNoPool[] = []
    const pulados: FalhaDeTentativaDeProvedor[] = []
    for (const entrada of this.entradasOrdenadas) {
      if (!entrada.configuracao.ligado) {
        continue
      }
      if (exigeFerramentas && entrada.configuracao.suportaFerramentas === false) {
        pulados.push({
          provedorId: entrada.configuracao.id,
          motivo: 'sem_suporte_a_ferramentas',
        })
        continue
      }
      const estado = await this.obterEstadoAtualizado(entrada.configuracao.id, agoraEmMs)
      if (estado.situacao === 'disponivel') {
        elegiveis.push(entrada)
      }
    }
    return { elegiveis, pulados }
  }

  private async obterEstadoAtualizado(
    provedorId: string,
    agoraEmMs: number,
  ): Promise<EstadoDoProvedor> {
    const estado = await this.repositorioDeEstado.obter(provedorId)
    if (ehEsperaExpirada(estado, agoraEmMs)) {
      await this.repositorioDeEstado.salvar(provedorId, ESTADO_DISPONIVEL)
      return ESTADO_DISPONIVEL
    }
    return estado
  }

  private async tentarEntrada(
    entrada: EntradaDeProvedorNoPool,
    pedido: PedidoDeConversa,
    falhas: RegistroDeFalhaInterna[],
  ): Promise<RespostaDeConversa | undefined> {
    try {
      const resposta = await entrada.cliente.conversar(pedido)
      const respostaComProvedor: RespostaDeConversa =
        resposta.provedorId !== undefined
          ? resposta
          : { ...resposta, provedorId: entrada.configuracao.id }
      await registrarUsoDoPool(this.registradorDeUso, this.relogio, {
        configuracao: entrada.configuracao,
        resultado: 'ok',
        resposta: respostaComProvedor,
      })
      return respostaComProvedor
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

  private async criarErroDePoolEsgotado(
    falhas: readonly FalhaDeTentativaDeProvedor[],
  ): Promise<NenhumProvedorDisponivel> {
    const agoraEmMs = this.relogio.agoraEmMilissegundos()
    const estadosAtivos: EstadoDoProvedor[] = []
    for (const entrada of this.entradasOrdenadas) {
      if (!entrada.configuracao.ligado) {
        continue
      }
      estadosAtivos.push(await this.repositorioDeEstado.obter(entrada.configuracao.id))
    }
    return NenhumProvedorDisponivel.comProximoReset(
      encontrarProximoResetMaisCedo(estadosAtivos, agoraEmMs),
      falhas,
    )
  }
}
