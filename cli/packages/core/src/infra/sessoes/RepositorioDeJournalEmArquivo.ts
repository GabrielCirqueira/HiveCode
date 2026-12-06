import { createReadStream } from 'node:fs'
import { chmod, mkdir, open, readdir, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import type { RegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'
import { truncarRegistro } from '@/dominio/sessao/truncarRegistro'
import type {
  RepositorioDeJournal,
  ResultadoDoAcrescimo,
  ResumoDeJournal,
} from '@/portas/sessao/RepositorioDeJournal'

const LIMITE_DE_BYTES_DA_SESSAO = 50 * 1024 * 1024
const AVISO_DE_PROXIMIDADE_BYTES = 40 * 1024 * 1024

export function obterDiretorioPadraoDeJournals(diretorioHome?: string): string {
  return join(diretorioHome ?? homedir(), '.local', 'share', 'hivecode', 'sessoes')
}

function nomeSeguro(idDaSessao: string): string {
  const limpo = idDaSessao.replace(/[^A-Za-z0-9_-]/g, '_')
  return limpo.length > 0 ? limpo : 'sessao'
}

export class RepositorioDeJournalEmArquivo implements RepositorioDeJournal {
  constructor(private readonly diretorio: string) {}

  async acrescentar(idDaSessao: string, registro: RegistroDeSessao): Promise<ResultadoDoAcrescimo> {
    await mkdir(this.diretorio, { recursive: true, mode: 0o700 })
    await chmod(this.diretorio, 0o700)
    const caminho = join(this.diretorio, `${nomeSeguro(idDaSessao)}.jsonl`)
    const tamanhoAtual = await this.tamanho(caminho)
    if (tamanhoAtual >= LIMITE_DE_BYTES_DA_SESSAO) {
      return 'limite_atingido'
    }
    const linha = `${JSON.stringify(truncarRegistro(registro))}\n`
    const arquivo = await open(caminho, 'a', 0o600)
    try {
      await arquivo.write(linha)
      await arquivo.sync()
    } finally {
      await arquivo.close()
    }
    await chmod(caminho, 0o600)
    const tamanhoNovo = tamanhoAtual + Buffer.byteLength(linha)
    return tamanhoNovo >= AVISO_DE_PROXIMIDADE_BYTES ? 'proximo_do_limite' : 'gravado'
  }

  async listar(): Promise<readonly ResumoDeJournal[]> {
    let nomes: string[]
    try {
      nomes = await readdir(this.diretorio)
    } catch {
      return []
    }
    const resumos: ResumoDeJournal[] = []
    for (const nome of nomes) {
      if (!nome.endsWith('.jsonl')) {
        continue
      }
      resumos.push(await this.resumo(nome))
    }
    return resumos
  }

  async lerLinhas(idDaSessao: string, aoLerLinha: (linha: string) => void): Promise<void> {
    const caminho = join(this.diretorio, `${nomeSeguro(idDaSessao)}.jsonl`)
    const fluxo = createReadStream(caminho, { encoding: 'utf8' })
    const leitor = createInterface({ input: fluxo, crlfDelay: Infinity })
    for await (const linha of leitor) {
      if (linha.length > 0) {
        aoLerLinha(linha)
      }
    }
  }

  private async tamanho(caminho: string): Promise<number> {
    try {
      return (await stat(caminho)).size
    } catch {
      return 0
    }
  }

  private async resumo(nome: string): Promise<ResumoDeJournal> {
    const caminho = join(this.diretorio, nome)
    const tamanhoBytes = (await stat(caminho)).size
    const primeira = await this.primeiraLinha(caminho)
    const registro = this.lerCabecalho(primeira)
    return {
      id: nome.slice(0, -'.jsonl'.length),
      tamanhoBytes,
      ...(registro.inicio ? { inicio: registro.inicio } : {}),
      ...(registro.projeto ? { projeto: registro.projeto } : {}),
    }
  }

  private async primeiraLinha(caminho: string): Promise<string> {
    const arquivo = await open(caminho, 'r')
    try {
      const buffer = Buffer.alloc(64 * 1024)
      const lido = await arquivo.read(buffer, 0, buffer.length, 0)
      return buffer.subarray(0, lido.bytesRead).toString('utf8').split('\n')[0] ?? ''
    } finally {
      await arquivo.close()
    }
  }

  private lerCabecalho(linha: string): { readonly inicio?: string; readonly projeto?: string } {
    try {
      const registro = JSON.parse(linha) as {
        instante?: string
        dados?: { ambiente?: { projeto?: { nome?: string } } }
      }
      return {
        ...(registro.instante ? { inicio: registro.instante } : {}),
        ...(registro.dados?.ambiente?.projeto?.nome
          ? { projeto: registro.dados.ambiente.projeto.nome }
          : {}),
      }
    } catch {
      return {}
    }
  }
}
