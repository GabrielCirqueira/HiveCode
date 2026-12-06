import {
  ehArquivoJsOuTs,
  extrairPacotesExternos,
} from '@/dominio/verificacao/extrairPacotesExternos'
import type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

const SECOES_DE_DEPENDENCIAS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
]

function listarCaminhosAncestrais(
  caminhoDoArquivo: string,
  nomeDoArquivo: string,
): readonly string[] {
  const normalizado = caminhoDoArquivo.replaceAll('\\', '/').replace(/^\.\//, '')
  const partes = normalizado.split('/')
  partes.pop()
  const caminhos: string[] = []
  for (let i = partes.length; i >= 0; i--) {
    caminhos.push(i === 0 ? nomeDoArquivo : `${partes.slice(0, i).join('/')}/${nomeDoArquivo}`)
  }
  return caminhos
}

function removerComentariosETrailingComma(bruto: string): string {
  const semComentarios = bruto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1')
  return semComentarios.replace(/,\s*([}\]])/g, '$1')
}

function extrairAliasesDeTsconfig(jsonBruto: string): readonly string[] {
  try {
    const dados = JSON.parse(removerComentariosETrailingComma(jsonBruto)) as {
      readonly compilerOptions?: { readonly paths?: Record<string, unknown> }
    }
    const paths = dados.compilerOptions?.paths
    return paths && typeof paths === 'object' ? Object.keys(paths) : []
  } catch {
    return []
  }
}

async function coletarAliasesDeTsconfig(
  sistemaDeArquivos: SistemaDeArquivos,
  caminhoDoArquivo: string,
): Promise<readonly string[]> {
  const aliases = new Set<string>()
  for (const caminhoTsconfig of listarCaminhosAncestrais(caminhoDoArquivo, 'tsconfig.json')) {
    try {
      if (!(await sistemaDeArquivos.existe(caminhoTsconfig))) continue
      const texto = await sistemaDeArquivos.lerTexto(caminhoTsconfig)
      for (const alias of extrairAliasesDeTsconfig(texto)) {
        aliases.add(alias)
      }
    } catch {}
  }
  return Array.from(aliases)
}

function adicionarDependenciasDoJson(jsonBruto: string, destino: Set<string>): boolean {
  try {
    const dados = JSON.parse(jsonBruto) as Record<string, unknown>
    if (typeof dados.name === 'string' && dados.name.length > 0) {
      destino.add(dados.name)
    }
    for (const secao of SECOES_DE_DEPENDENCIAS) {
      const mapa = dados[secao]
      if (mapa && typeof mapa === 'object') {
        for (const nome of Object.keys(mapa as Record<string, unknown>)) {
          destino.add(nome)
        }
      }
    }
    return true
  } catch {
    return false
  }
}

async function coletarDependenciasAncestrais(
  sistemaDeArquivos: SistemaDeArquivos,
  caminhoDoArquivo: string,
): Promise<ReadonlySet<string> | undefined> {
  const declaradas = new Set<string>()
  let encontrouAlgum = false
  for (const caminhoPackage of listarCaminhosAncestrais(caminhoDoArquivo, 'package.json')) {
    try {
      if (!(await sistemaDeArquivos.existe(caminhoPackage))) continue
      const valido = adicionarDependenciasDoJson(
        await sistemaDeArquivos.lerTexto(caminhoPackage),
        declaradas,
      )
      encontrouAlgum = encontrouAlgum || valido
    } catch {}
  }
  return encontrouAlgum ? declaradas : undefined
}

export async function detectarDependenciasAusentesNoArquivo(
  sistemaDeArquivos: SistemaDeArquivos,
  caminhoDoArquivo: string,
  conteudo: string,
): Promise<readonly string[]> {
  if (!ehArquivoJsOuTs(caminhoDoArquivo)) {
    return []
  }
  const aliases = await coletarAliasesDeTsconfig(sistemaDeArquivos, caminhoDoArquivo)
  const importados = extrairPacotesExternos(conteudo, aliases)
  if (importados.length === 0) {
    return []
  }
  const declaradas = await coletarDependenciasAncestrais(sistemaDeArquivos, caminhoDoArquivo)
  if (!declaradas) {
    return []
  }
  return importados.filter((pacote) => !declaradas.has(pacote))
}

export function formatarAvisoDeDependenciasAusentes(ausentes: readonly string[]): string {
  if (ausentes.length === 0) {
    return ''
  }
  const lista = ausentes.map((p) => `\`${p}\``).join(', ')
  return `\nAviso: o(s) pacote(s) ${lista} não está(ão) no package.json. Não o use ou peça ao usuário para instalá-lo.`
}
