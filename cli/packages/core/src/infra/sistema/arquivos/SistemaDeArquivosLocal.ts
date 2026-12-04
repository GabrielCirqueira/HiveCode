import { existsSync, lstatSync, mkdirSync, readdirSync, realpathSync } from 'node:fs'
import { readFile, unlink, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { resolverCaminhoSeguro } from '@/infra/sistema/arquivos/resolverCaminhoSeguro'
import type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

function converterParaPosix(caminho: string): string {
  return caminho.replaceAll('\\', '/')
}

function coletarArquivos(raizReal: string, diretorioAtual: string, acumulador: string[]): void {
  const entradas = readdirSync(diretorioAtual, { withFileTypes: true })
  for (const entrada of entradas) {
    if (entrada.isSymbolicLink()) {
      continue
    }
    const caminhoCompleto = join(diretorioAtual, entrada.name)
    if (entrada.isDirectory()) {
      coletarArquivos(raizReal, caminhoCompleto, acumulador)
      continue
    }
    if (entrada.isFile()) {
      acumulador.push(converterParaPosix(relative(raizReal, caminhoCompleto)))
    }
  }
}

export class SistemaDeArquivosLocal implements SistemaDeArquivos {
  private readonly raizDoProjeto: string

  constructor(raizDoProjeto: string) {
    this.raizDoProjeto = resolve(raizDoProjeto)
  }

  async lerTexto(caminhoRelativo: string): Promise<string> {
    const caminhoSeguro = resolverCaminhoSeguro(this.raizDoProjeto, caminhoRelativo)
    return await readFile(caminhoSeguro, 'utf8')
  }

  async escreverTexto(caminhoRelativo: string, conteudo: string): Promise<void> {
    const caminhoSeguro = resolverCaminhoSeguro(this.raizDoProjeto, caminhoRelativo)
    mkdirSync(dirname(caminhoSeguro), { recursive: true })
    await writeFile(caminhoSeguro, conteudo, 'utf8')
  }

  async remover(caminhoRelativo: string): Promise<void> {
    const caminhoSeguro = resolverCaminhoSeguro(this.raizDoProjeto, caminhoRelativo)
    if (!existsSync(caminhoSeguro)) {
      return
    }
    await unlink(caminhoSeguro)
  }

  async existe(caminhoRelativo: string): Promise<boolean> {
    const caminhoSeguro = resolverCaminhoSeguro(this.raizDoProjeto, caminhoRelativo)
    return existsSync(caminhoSeguro)
  }

  async listar(caminhoRelativo: string): Promise<readonly string[]> {
    const alvo = resolverCaminhoSeguro(this.raizDoProjeto, caminhoRelativo)
    const raizReal = realpathSync(this.raizDoProjeto)
    const estatistica = lstatSync(alvo)
    if (estatistica.isFile()) {
      return [converterParaPosix(relative(raizReal, alvo))]
    }
    const arquivos: string[] = []
    coletarArquivos(raizReal, alvo, arquivos)
    return arquivos.sort()
  }
}
