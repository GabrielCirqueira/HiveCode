export type IoDeAbertura = {
  definirTitulo: (titulo: string) => void
  definirLinhas: (linhas: readonly string[]) => void
  lerLinha: (prompt: string) => Promise<string>
  confirmar: (pergunta: string) => Promise<boolean>
}
