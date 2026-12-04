export interface SistemaDeArquivos {
  lerTexto(caminhoRelativo: string): Promise<string>
  escreverTexto(caminhoRelativo: string, conteudo: string): Promise<void>
  remover(caminhoRelativo: string): Promise<void>
  existe(caminhoRelativo: string): Promise<boolean>
  listar(caminhoRelativo: string): Promise<readonly string[]>
}
