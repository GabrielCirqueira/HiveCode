import type { RegistroDeFalhaInterna } from '@/aplicacao/pool/analisarFalhasDoPedido'
import { RequisicaoCancelada } from '@/dominio/erros/RequisicaoCancelada'
import type { RepositorioDeEstadoDosProvedores } from '@/portas/provedores/RepositorioDeEstadoDosProvedores'

const LIMITE_COOLDOWN_CURTO_SEGUNDOS = 5
const MAX_RETENTATIVAS_COOLDOWN_CURTO = 2

export type FuncaoDeEspera = (ms: number, sinal?: AbortSignal) => Promise<void>

function calcularEsperaDeCooldownCurtoMs(
  falha: RegistroDeFalhaInterna,
  retentativasUsadas: number,
): number | undefined {
  if (falha.motivoDeTroca !== 'limite' || retentativasUsadas >= MAX_RETENTATIVAS_COOLDOWN_CURTO) {
    return undefined
  }
  const segundos = falha.voltaEmSegundos
  if (segundos === undefined || segundos <= 0 || segundos > LIMITE_COOLDOWN_CURTO_SEGUNDOS) {
    return undefined
  }
  return segundos * 1_000
}

function aguardarComCancelamento(ms: number, sinal?: AbortSignal): Promise<void> {
  if (sinal?.aborted) {
    return Promise.reject(RequisicaoCancelada.peloUsuario('pool'))
  }
  return new Promise((resolver, rejeitar) => {
    const aoCancelar = () => {
      clearTimeout(temporizador)
      rejeitar(RequisicaoCancelada.peloUsuario('pool'))
    }
    const temporizador = setTimeout(() => {
      sinal?.removeEventListener('abort', aoCancelar)
      resolver()
    }, ms)
    sinal?.addEventListener('abort', aoCancelar, { once: true })
  })
}

export async function tentarComEsperaDeCooldownCurto<T>(opcoes: {
  readonly provedorId: string
  readonly tentar: () => Promise<T>
  readonly tratarErro: (erro: unknown) => Promise<RegistroDeFalhaInterna>
  readonly repositorioDeEstado: RepositorioDeEstadoDosProvedores
  readonly aguardarMs?: FuncaoDeEspera
  readonly sinal?: AbortSignal
}): Promise<
  | { readonly sucesso: true; readonly valor: T }
  | { readonly sucesso: false; readonly falha: RegistroDeFalhaInterna }
> {
  const aguardar = opcoes.aguardarMs ?? aguardarComCancelamento
  for (let retentativa = 0; ; retentativa++) {
    try {
      return { sucesso: true, valor: await opcoes.tentar() }
    } catch (erro) {
      const falha = await opcoes.tratarErro(erro)
      const esperaCurtaMs = calcularEsperaDeCooldownCurtoMs(falha, retentativa)
      if (esperaCurtaMs === undefined) {
        return { sucesso: false, falha }
      }
      await aguardar(esperaCurtaMs, opcoes.sinal)
      await opcoes.repositorioDeEstado.salvar(opcoes.provedorId, { situacao: 'disponivel' })
    }
  }
}
