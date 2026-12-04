export const TAMANHO_MAXIMO_DA_SAIDA = 32_000

export function truncarSaidaDaFerramenta(
  saida: string,
  limiteEmCaracteres = TAMANHO_MAXIMO_DA_SAIDA,
): string {
  if (saida.length <= limiteEmCaracteres) {
    return saida
  }
  const trecho = saida.slice(0, limiteEmCaracteres)
  const aviso = `\n\n[SAÍDA TRUNCADA: exibidos ${limiteEmCaracteres} de ${saida.length} caracteres. Solicite uma faixa menor de linhas ou um filtro mais específico.]`
  return `${trecho}${aviso}`
}

