function ehObjetoPlano(valor: unknown): valor is Record<string, unknown> {
  return valor !== null && typeof valor === 'object' && !Array.isArray(valor)
}

export function mesclarMetadadosDoProvedor(
  atual: Record<string, unknown> | undefined,
  novo: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  const resultado: Record<string, unknown> = atual ? { ...atual } : {}
  for (const [chave, valor] of Object.entries(novo)) {
    const existente = resultado[chave]
    if (ehObjetoPlano(existente) && ehObjetoPlano(valor)) {
      resultado[chave] = mesclarMetadadosDoProvedor(existente, valor)
      continue
    }
    resultado[chave] = valor
  }
  return resultado
}
