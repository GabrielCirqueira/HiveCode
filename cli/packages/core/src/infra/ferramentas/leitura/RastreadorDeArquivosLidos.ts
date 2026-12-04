import { normalizarCaminhoRelativo } from '@/infra/ferramentas/suporte/filtroDeArquivosDoProjeto'

export class RastreadorDeArquivosLidos {
  private readonly lidos = new Set<string>()

  registrarLeitura(caminho: string): void {
    this.lidos.add(normalizarCaminhoRelativo(caminho))
  }

  foiLido(caminho: string): boolean {
    return this.lidos.has(normalizarCaminhoRelativo(caminho))
  }

  limpar(): void {
    this.lidos.clear()
  }
}
