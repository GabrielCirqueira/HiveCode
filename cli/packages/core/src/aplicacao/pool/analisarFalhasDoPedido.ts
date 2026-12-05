import type { FalhaDeTentativaDeProvedor } from '@/dominio/erros/NenhumProvedorDisponivel'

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
