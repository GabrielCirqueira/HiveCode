import { encontrarProximoResetMaisCedo } from '@/aplicacao/pool/calcularEsperaAteReset'
import {
  type FalhaDeTentativaDeProvedor,
  NenhumProvedorDisponivel,
} from '@/dominio/erros/NenhumProvedorDisponivel'
import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'
import type { EstadoDoProvedor } from '@/dominio/provedores/EstadoDoProvedor'
import type { RepositorioDeEstadoDosProvedores } from '@/portas/provedores/RepositorioDeEstadoDosProvedores'

export type RegistroDeFalhaInterna = {
  readonly falha: FalhaDeTentativaDeProvedor
  readonly chaveDeErro400?: string
  readonly erroOriginal: unknown
}

export function ehErroDeCorpoEquivalenteEmTodos(
  registros: readonly RegistroDeFalhaInterna[],
): boolean {
  if (registros.length < 2) {
    return false
  }
  const primeiraChave = registros[0]?.chaveDeErro400
  if (primeiraChave === undefined || primeiraChave.length === 0) {
    return false
  }
  return registros.every((item) => item.chaveDeErro400 === primeiraChave)
}

export function extrairFalhasPublicas(
  registros: readonly RegistroDeFalhaInterna[],
): readonly FalhaDeTentativaDeProvedor[] {
  return registros.map((item) => item.falha)
}

export async function montarErroDePoolEsgotado(
  entradas: readonly { readonly configuracao: ConfiguracaoDeProvedor }[],
  repositorioDeEstado: RepositorioDeEstadoDosProvedores,
  agoraEmMs: number,
  falhas: readonly FalhaDeTentativaDeProvedor[],
): Promise<NenhumProvedorDisponivel> {
  const estadosAtivos: EstadoDoProvedor[] = []
  for (const entrada of entradas) {
    if (!entrada.configuracao.ligado) {
      continue
    }
    estadosAtivos.push(await repositorioDeEstado.obter(entrada.configuracao.id))
  }
  return NenhumProvedorDisponivel.comProximoReset(
    encontrarProximoResetMaisCedo(estadosAtivos, agoraEmMs),
    falhas,
  )
}
