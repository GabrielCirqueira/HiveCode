export interface RepositorioDeOffset {
  ler(idDaSessao: string): number
  gravar(idDaSessao: string, sequencia: number): void
}
