import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { PendenciaDeRelatorio } from '@/dominio/relatorio/PendenciaDeRelatorio'

export class FilaDeRelatoriosPendentes {
  constructor(private readonly arquivo: string) {}

  async listar(): Promise<PendenciaDeRelatorio[]> {
    try {
      const bruto = JSON.parse(await readFile(this.arquivo, 'utf8')) as PendenciaDeRelatorio[]
      return Array.isArray(bruto) ? bruto : []
    } catch {
      return []
    }
  }

  async guardar(pedido: PendenciaDeRelatorio): Promise<void> {
    const atual = await this.listar()
    const semEste = atual.filter((item) => item.idDaSessao !== pedido.idDaSessao)
    await mkdir(dirname(this.arquivo), { recursive: true, mode: 0o700 })
    await writeFile(this.arquivo, JSON.stringify([...semEste, pedido]), { mode: 0o600 })
    await chmod(this.arquivo, 0o600)
  }

  async remover(idDaSessao: string): Promise<void> {
    const restante = (await this.listar()).filter((item) => item.idDaSessao !== idDaSessao)
    await mkdir(dirname(this.arquivo), { recursive: true, mode: 0o700 })
    await writeFile(this.arquivo, JSON.stringify(restante), { mode: 0o600 })
  }
}
