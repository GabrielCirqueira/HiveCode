import { ArquivoForaDoProjeto } from '../../dominio/erros/ArquivoForaDoProjeto'
import type { SistemaDeArquivos } from '../../portas/sistema/SistemaDeArquivos'

function normalizarCaminhoSeguro(caminho: string): string {
  const limpo = caminho.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/+$/, '')
  if (limpo.startsWith('/') || limpo.split('/').includes('..')) {
    throw ArquivoForaDoProjeto.noCaminho(caminho)
  }
  return limpo
}

export class SistemaDeArquivosFalso implements SistemaDeArquivos {
  private readonly arquivos = new Map<string, string>()

  constructor(arquivosIniciais: Readonly<Record<string, string>> = {}) {
    for (const [caminho, conteudo] of Object.entries(arquivosIniciais)) {
      this.arquivos.set(normalizarCaminhoSeguro(caminho), conteudo)
    }
  }

  async lerTexto(caminhoRelativo: string): Promise<string> {
    const caminho = normalizarCaminhoSeguro(caminhoRelativo)
    const conteudo = this.arquivos.get(caminho)
    if (conteudo === undefined) {
      throw new Error(`Arquivo não encontrado no sistema falso: "${caminho}".`)
    }
    return conteudo
  }

  async escreverTexto(caminhoRelativo: string, conteudo: string): Promise<void> {
    const caminho = normalizarCaminhoSeguro(caminhoRelativo)
    this.arquivos.set(caminho, conteudo)
  }

  async remover(caminhoRelativo: string): Promise<void> {
    const caminho = normalizarCaminhoSeguro(caminhoRelativo)
    this.arquivos.delete(caminho)
  }

  async existe(caminhoRelativo: string): Promise<boolean> {
    const caminho = normalizarCaminhoSeguro(caminhoRelativo)
    return this.arquivos.has(caminho)
  }

  async listar(caminhoRelativo: string): Promise<readonly string[]> {
    const base =
      caminhoRelativo === '.' || caminhoRelativo === ''
        ? ''
        : `${normalizarCaminhoSeguro(caminhoRelativo)}/`
    return Array.from(this.arquivos.keys())
      .filter((chave) => base === '' || chave.startsWith(base))
      .sort()
  }
}
