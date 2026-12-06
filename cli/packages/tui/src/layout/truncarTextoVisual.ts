export function truncarPorPalavra(texto: string, limite: number): string {
  const limpo = texto.replace(/\s+/g, ' ').trim()
  if (limite <= 1 || limpo.length <= limite) {
    return limpo.slice(0, Math.max(0, limite))
  }
  const corte = limpo.slice(0, limite - 1)
  const ultimoEspaco = corte.lastIndexOf(' ')
  if (ultimoEspaco >= Math.floor(limite * 0.45)) {
    return `${corte.slice(0, ultimoEspaco).trimEnd()}…`
  }
  return `${corte.trimEnd()}…`
}
