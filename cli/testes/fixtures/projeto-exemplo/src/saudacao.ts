export function criarSaudacao(nome: string): string {
  const limpo = nome.trim()
  return limpo.length > 0 ? `Olá, ${limpo}!` : 'Olá!'
}
