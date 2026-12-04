import type { SistemaDeArquivos } from '@hivecode/core'

const LIMITE_DE_SUGESTOES_DE_ARQUIVO = 6

const IGNORADOS = ['node_modules/', '.git/', 'dist/', 'coverage/', '.bun/']

function deveIgnorar(caminho: string): boolean {
  if (caminho.startsWith('.')) {
    return true
  }
  return IGNORADOS.some((prefixo) => caminho.includes(prefixo))
}

export function criarSugestorDeArquivosDoProjeto(
  sistemaDeArquivos: SistemaDeArquivos,
): (consulta: string) => Promise<readonly string[]> {
  return async (consulta: string) => {
    const arquivos = await sistemaDeArquivos.listar('.')
    const termo = consulta.trim().toLowerCase()
    return arquivos
      .filter((caminho) => !deveIgnorar(caminho))
      .filter((caminho) => termo.length === 0 || caminho.toLowerCase().includes(termo))
      .slice(0, LIMITE_DE_SUGESTOES_DE_ARQUIVO)
  }
}
