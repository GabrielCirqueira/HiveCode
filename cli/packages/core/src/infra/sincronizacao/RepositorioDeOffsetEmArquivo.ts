import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { RepositorioDeOffset } from '@/portas/sincronizacao/RepositorioDeOffset'

export class RepositorioDeOffsetEmArquivo implements RepositorioDeOffset {
  constructor(private readonly diretorio: string) {}

  ler(idDaSessao: string): number {
    try {
      const texto = readFileSync(this.caminho(idDaSessao), 'utf8').trim()
      const valor = Number(texto)
      return Number.isInteger(valor) && valor >= -1 ? valor : -1
    } catch {
      return -1
    }
  }

  gravar(idDaSessao: string, sequencia: number): void {
    const caminho = this.caminho(idDaSessao)
    mkdirSync(dirname(caminho), { recursive: true, mode: 0o700 })
    writeFileSync(caminho, `${sequencia}\n`, { mode: 0o600 })
  }

  private caminho(idDaSessao: string): string {
    const seguro = idDaSessao.replace(/[^A-Za-z0-9_-]/g, '_')
    return join(this.diretorio, `${seguro}.offset`)
  }
}
