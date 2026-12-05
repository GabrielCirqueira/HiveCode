import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import type { SistemaDeArquivos } from '@hivecode/core'

const LIMITE_DE_SUGESTOES_DE_ARQUIVO = 50
const ORCAMENTO_INDEXACAO_MS = 150
const TTL_CACHE_MS = 30_000

const DIRETORIOS_IGNORADOS = new Set([
  'node_modules',
  'vendor',
  '.git',
  'dist',
  'build',
  'var',
  'coverage',
  '.bun',
])

function deveIgnorarCaminho(caminho: string): boolean {
  const partes = caminho.split('/')
  if (caminho.startsWith('.')) {
    return true
  }
  return partes.some((parte) => DIRETORIOS_IGNORADOS.has(parte))
}

async function lerEntradasDoDiretorio(caminho: string) {
  try {
    return await readdir(caminho, { withFileTypes: true })
  } catch {
    return []
  }
}

function coletarEntradasValidas(
  entradas: readonly { readonly name: string; readonly isDirectory: () => boolean }[],
  relativo: string,
  pilha: string[],
  arquivos: string[],
): void {
  for (const entrada of entradas) {
    if (entrada.name.startsWith('.') || DIRETORIOS_IGNORADOS.has(entrada.name)) {
      continue
    }
    const proximo = relativo.length > 0 ? `${relativo}/${entrada.name}` : entrada.name
    if (entrada.isDirectory()) {
      pilha.push(proximo)
    } else {
      arquivos.push(proximo)
    }
  }
}

async function indexarDiretorioComPoda(
  raiz: string,
  limiteTempoMs: number,
): Promise<readonly string[]> {
  const inicio = performance.now()
  const arquivos: string[] = []
  const pilha: string[] = ['']

  while (pilha.length > 0 && performance.now() - inicio < limiteTempoMs) {
    const relativo = pilha.pop() ?? ''
    const absoluto = relativo.length > 0 ? join(raiz, relativo) : raiz
    const entradas = await lerEntradasDoDiretorio(absoluto)
    coletarEntradasValidas(entradas, relativo, pilha, arquivos)
  }
  return arquivos.sort()
}

export function criarSugestorDeArquivosDoProjeto(
  sistemaDeArquivos: SistemaDeArquivos,
  diretorioRaiz?: string,
): (consulta: string) => Promise<readonly string[]> {
  let cache: readonly string[] | undefined
  let atualizadoEmMs = 0

  const obterLista = async (): Promise<readonly string[]> => {
    const agora = Date.now()
    if (cache && agora - atualizadoEmMs < TTL_CACHE_MS) {
      return cache
    }
    cache = diretorioRaiz
      ? await indexarDiretorioComPoda(diretorioRaiz, ORCAMENTO_INDEXACAO_MS)
      : (await sistemaDeArquivos.listar('.')).filter((c) => !deveIgnorarCaminho(c))
    atualizadoEmMs = agora
    return cache
  }

  return async (consulta: string) => {
    const arquivos = await obterLista()
    const termo = consulta.trim().toLowerCase()
    return arquivos
      .filter((caminho) => termo.length === 0 || caminho.toLowerCase().includes(termo))
      .slice(0, LIMITE_DE_SUGESTOES_DE_ARQUIVO)
  }
}
