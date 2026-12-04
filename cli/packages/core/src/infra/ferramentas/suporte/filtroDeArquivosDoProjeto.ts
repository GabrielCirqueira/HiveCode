import { criarFiltroGitignore } from '@/infra/ferramentas/suporte/filtroGitignore'
import type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

const SUFIXOS_ENV_PERMITIDOS = ['.env.example', '.env.sample', '.env.template']

export function normalizarCaminhoRelativo(caminho: string): string {
  return caminho.trim().replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/+$/, '')
}

export function ehArquivoEnvBloqueado(caminho: string): boolean {
  const nome = normalizarCaminhoRelativo(caminho).split('/').pop()?.toLowerCase() ?? ''
  if (SUFIXOS_ENV_PERMITIDOS.includes(nome)) {
    return false
  }
  return nome === '.env' || nome.startsWith('.env.')
}

export async function carregarFiltroGitignore(
  sistemaDeArquivos: SistemaDeArquivos,
): Promise<(caminho: string) => boolean> {
  try {
    const existe = await sistemaDeArquivos.existe('.gitignore')
    if (!existe) {
      return criarFiltroGitignore('')
    }
    const conteudo = await sistemaDeArquivos.lerTexto('.gitignore')
    return criarFiltroGitignore(conteudo)
  } catch {
    return criarFiltroGitignore('')
  }
}
