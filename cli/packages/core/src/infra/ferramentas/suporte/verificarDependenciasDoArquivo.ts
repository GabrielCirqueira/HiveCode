import {
  ehArquivoJsOuTs,
  extrairPacotesExternos,
} from '@/dominio/verificacao/extrairPacotesExternos'
import type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

function listarDiretoriosAncestrais(caminhoDoArquivo: string): readonly string[] {
  const normalizado = caminhoDoArquivo.replaceAll('\\', '/').replace(/^\.\//, '')
  const partes = normalizado.split('/')
  partes.pop()
  const diretorios: string[] = []
  for (let i = partes.length; i >= 0; i--) {
    diretorios.push(i === 0 ? 'package.json' : `${partes.slice(0, i).join('/')}/package.json`)
  }
  return diretorios
}

function coletarDependenciasDeclaradas(jsonBruto: string): ReadonlySet<string> | undefined {
  try {
    const dados = JSON.parse(jsonBruto) as Record<string, unknown>
    const chaves = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']
    const declaradas = new Set<string>()
    for (const secao of chaves) {
      const mapa = dados[secao]
      if (mapa && typeof mapa === 'object') {
        for (const nome of Object.keys(mapa as Record<string, unknown>)) {
          declaradas.add(nome)
        }
      }
    }
    return declaradas
  } catch {
    return undefined
  }
}

export async function detectarDependenciasAusentesNoArquivo(
  sistemaDeArquivos: SistemaDeArquivos,
  caminhoDoArquivo: string,
  conteudo: string,
): Promise<readonly string[]> {
  if (!ehArquivoJsOuTs(caminhoDoArquivo)) {
    return []
  }
  const importados = extrairPacotesExternos(conteudo)
  if (importados.length === 0) {
    return []
  }
  for (const caminhoPackage of listarDiretoriosAncestrais(caminhoDoArquivo)) {
    try {
      if (!(await sistemaDeArquivos.existe(caminhoPackage))) {
        continue
      }
      const declaradas = coletarDependenciasDeclaradas(
        await sistemaDeArquivos.lerTexto(caminhoPackage),
      )
      if (!declaradas) {
        return []
      }
      return importados.filter((pacote) => !declaradas.has(pacote))
    } catch {
      return []
    }
  }
  return []
}

export function formatarAvisoDeDependenciasAusentes(ausentes: readonly string[]): string {
  if (ausentes.length === 0) {
    return ''
  }
  const lista = ausentes.map((p) => `\`${p}\``).join(', ')
  return `\nAviso: o(s) pacote(s) ${lista} não está(ão) no package.json. Não o use ou peça ao usuário para instalá-lo.`
}
