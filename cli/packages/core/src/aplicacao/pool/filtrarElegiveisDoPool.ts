import { CompactadorDeHistorico } from '@/aplicacao/contexto/CompactadorDeHistorico'
import { ehEsperaExpirada } from '@/aplicacao/pool/calcularEsperaAteReset'
import type { JanelaDeTokensPorMinuto } from '@/aplicacao/pool/JanelaDeTokensPorMinuto'
import { ordenarEntradasParaPedido } from '@/aplicacao/pool/ordenarEntradasParaPedido'
import type { PedidoDeConversa } from '@/dominio/conversa/Conversa'
import type { FalhaDeTentativaDeProvedor } from '@/dominio/erros/NenhumProvedorDisponivel'
import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'
import type {
  EstadoDoProvedor,
  ResumoDeEstadoDoProvedor,
} from '@/dominio/provedores/EstadoDoProvedor'
import type { RepositorioDeEstadoDosProvedores } from '@/portas/provedores/RepositorioDeEstadoDosProvedores'

const ESTADO_DISPONIVEL: EstadoDoProvedor = { situacao: 'disponivel' }
const LIMITE_MINIMO_COMPACTACAO_PRESSAO = 4_096

export type EntradaFiltravel = {
  readonly configuracao: ConfiguracaoDeProvedor
}

export type ContextoDeSelecaoDoPool = {
  readonly exigeFerramentas: boolean
  readonly tokensEstimados: number
  readonly preferenciaDeProvedorId?: string
  readonly agoraEmMs: number
  readonly repositorioDeEstado: RepositorioDeEstadoDosProvedores
  readonly janelaDeTokens: JanelaDeTokensPorMinuto
  readonly tetosObservados?: ReadonlyMap<string, number>
}

export type ResultadoDeSelecaoDoPool<T> = {
  readonly elegiveis: readonly T[]
  readonly pulados: readonly FalhaDeTentativaDeProvedor[]
  readonly todosPuladosPorTamanho: boolean
}

function verificarLimitesDeTokens(
  config: ConfiguracaoDeProvedor,
  contexto: ContextoDeSelecaoDoPool,
): FalhaDeTentativaDeProvedor | undefined {
  const tetoObservado = contexto.tetosObservados?.get(config.id)
  if (
    (config.limiteDeContexto !== undefined && contexto.tokensEstimados > config.limiteDeContexto) ||
    (config.limiteDeTokensPorRequisicao !== undefined &&
      contexto.tokensEstimados > config.limiteDeTokensPorRequisicao) ||
    (tetoObservado !== undefined && contexto.tokensEstimados > tetoObservado)
  ) {
    return { provedorId: config.id, motivo: 'tokens_excedidos' }
  }
  if (config.limiteDeTokensPorMinuto !== undefined) {
    const usoAtual = contexto.janelaDeTokens.obterUsoAtual(config.id, contexto.agoraEmMs)
    if (usoAtual + contexto.tokensEstimados > config.limiteDeTokensPorMinuto) {
      const retorno = contexto.janelaDeTokens.estimarRetornoEmUtc(config.id, contexto.agoraEmMs)
      return { provedorId: config.id, motivo: `limite_por_minuto (volta em ${retorno})` }
    }
  }
  return undefined
}

export async function obterEstadoAtualizadoDoProvedor(
  repositorioDeEstado: RepositorioDeEstadoDosProvedores,
  provedorId: string,
  agoraEmMs: number,
): Promise<EstadoDoProvedor> {
  const estado = await repositorioDeEstado.obter(provedorId)
  if (ehEsperaExpirada(estado, agoraEmMs)) {
    await repositorioDeEstado.salvar(provedorId, ESTADO_DISPONIVEL)
    return ESTADO_DISPONIVEL
  }
  return estado
}

async function avaliarEntrada<T extends EntradaFiltravel>(
  entrada: T,
  contexto: ContextoDeSelecaoDoPool,
): Promise<
  | { readonly tipo: 'elegivel'; readonly entrada: T }
  | { readonly tipo: 'ignorar' }
  | { readonly tipo: 'pular'; readonly falha: FalhaDeTentativaDeProvedor }
> {
  const config = entrada.configuracao
  if (!config.ligado) {
    return { tipo: 'ignorar' }
  }
  if (contexto.exigeFerramentas && config.suportaFerramentas === false) {
    return { tipo: 'pular', falha: { provedorId: config.id, motivo: 'sem_suporte_a_ferramentas' } }
  }
  const estado = await obterEstadoAtualizadoDoProvedor(
    contexto.repositorioDeEstado,
    config.id,
    contexto.agoraEmMs,
  )
  if (estado.situacao !== 'disponivel') {
    return { tipo: 'ignorar' }
  }
  const falhaDeLimite = verificarLimitesDeTokens(config, contexto)
  if (falhaDeLimite) {
    return { tipo: 'pular', falha: falhaDeLimite }
  }
  return { tipo: 'elegivel', entrada }
}

export async function selecionarEntradasElegiveis<T extends EntradaFiltravel>(
  entradas: readonly T[],
  contexto: ContextoDeSelecaoDoPool,
): Promise<ResultadoDeSelecaoDoPool<T>> {
  const ordenadas = ordenarEntradasParaPedido(
    entradas,
    contexto.exigeFerramentas,
    contexto.preferenciaDeProvedorId,
  )
  const elegiveis: T[] = []
  const pulados: FalhaDeTentativaDeProvedor[] = []
  let puladosPorTamanho = 0

  for (const entrada of ordenadas) {
    const avaliacao = await avaliarEntrada(entrada, contexto)
    if (avaliacao.tipo === 'elegivel') {
      elegiveis.push(avaliacao.entrada)
      continue
    }
    if (avaliacao.tipo === 'pular') {
      pulados.push(avaliacao.falha)
      if (avaliacao.falha.motivo === 'tokens_excedidos') {
        puladosPorTamanho += 1
      }
    }
  }

  return {
    elegiveis,
    pulados,
    todosPuladosPorTamanho: elegiveis.length === 0 && puladosPorTamanho > 0,
  }
}

export function montarResumoDeEstado(
  config: ConfiguracaoDeProvedor,
  estado: EstadoDoProvedor,
  tokensUsadosNoMinuto: number,
): ResumoDeEstadoDoProvedor {
  return {
    provedorId: config.id,
    modelo: config.modelo,
    prioridade: config.prioridade,
    ligado: config.ligado,
    estado,
    ...(config.origem !== undefined ? { origem: config.origem } : {}),
    ...(config.qualidade !== undefined ? { qualidade: config.qualidade } : {}),
    ...(config.limiteDeContexto !== undefined ? { limiteDeContexto: config.limiteDeContexto } : {}),
    ...(config.limiteDeTokensPorRequisicao !== undefined
      ? { limiteDeTokensPorRequisicao: config.limiteDeTokensPorRequisicao }
      : {}),
    ...(config.limiteDeTokensPorMinuto !== undefined
      ? { limiteDeTokensPorMinuto: config.limiteDeTokensPorMinuto }
      : {}),
    tokensUsadosNoMinuto,
  }
}

export function registrarTetoObservadoDeTokens(
  tetos: Map<string, number>,
  provedorId: string,
  tokensEstimados: number,
): void {
  const anterior = tetos.get(provedorId)
  const novoTeto = Math.max(1_024, Math.floor(tokensEstimados * 0.9))
  tetos.set(provedorId, anterior !== undefined ? Math.min(anterior, novoTeto) : novoTeto)
}

export async function compactarPedidoSobPressao(
  entradas: readonly EntradaFiltravel[],
  pedido: PedidoDeConversa,
  tetosObservados?: ReadonlyMap<string, number>,
): Promise<{ readonly pedido: PedidoDeConversa; readonly limiteUsado: number } | undefined> {
  const limites = entradas
    .filter((e) => e.configuracao.ligado)
    .map(
      (e) =>
        tetosObservados?.get(e.configuracao.id) ??
        e.configuracao.limiteDeTokensPorRequisicao ??
        e.configuracao.limiteDeContexto,
    )
    .filter((v): v is number => v !== undefined && v > 0)
  const limiteUsado = limites.length > 0 ? Math.min(...limites) : LIMITE_MINIMO_COMPACTACAO_PRESSAO
  const compactador = new CompactadorDeHistorico({ limiteDeContextoEmTokens: limiteUsado })
  const resultado = await compactador.compactar(pedido.mensagens)
  if (resultado.etapaAplicada === 'nenhuma') {
    return undefined
  }
  return { pedido: { ...pedido, mensagens: resultado.mensagens }, limiteUsado }
}
