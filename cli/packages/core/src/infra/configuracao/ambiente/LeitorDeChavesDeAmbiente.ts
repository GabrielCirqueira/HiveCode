import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { analisarArquivoEnv } from '@/infra/configuracao/ambiente/analisarArquivoEnv'
import type { ResolvedorDeChaves } from '@/portas/provedores/ResolvedorDeChaves'

export type OpcoesDoLeitorDeChaves = {
  readonly diretorioDoProjeto?: string
  readonly diretorioHome?: string
  readonly ambienteDoProcesso?: Readonly<Record<string, string | undefined>>
  readonly chavesSincronizadas?: Readonly<Record<string, string>>
}

function lerArquivoEnvSeExistir(caminho: string): Readonly<Record<string, string>> {
  if (!existsSync(caminho)) {
    return {}
  }
  const conteudo = readFileSync(caminho, 'utf8')
  return analisarArquivoEnv(conteudo)
}

function obterValorNaoVazio(valor: string | undefined): string | undefined {
  if (valor === undefined) {
    return undefined
  }
  const limpo = valor.trim()
  return limpo.length > 0 ? limpo : undefined
}

export class LeitorDeChavesDeAmbiente implements ResolvedorDeChaves {
  private readonly valoresDeArquivo: Readonly<Record<string, string>>
  private readonly chavesSincronizadas: Record<string, string>
  private readonly ambienteDoProcesso: Readonly<Record<string, string | undefined>>
  private readonly segredosRegistrados: Set<string>

  private constructor(
    valoresDeArquivo: Readonly<Record<string, string>>,
    ambienteDoProcesso: Readonly<Record<string, string | undefined>>,
    chavesSincronizadas: Readonly<Record<string, string>> = {},
  ) {
    this.valoresDeArquivo = valoresDeArquivo
    this.ambienteDoProcesso = ambienteDoProcesso
    this.chavesSincronizadas = {}
    this.segredosRegistrados = new Set<string>()
    for (const valor of Object.values(valoresDeArquivo)) {
      const limpo = obterValorNaoVazio(valor)
      if (limpo) {
        this.segredosRegistrados.add(limpo)
      }
    }
    this.registrarChavesSincronizadas(chavesSincronizadas)
  }

  static carregar(opcoes: OpcoesDoLeitorDeChaves = {}): LeitorDeChavesDeAmbiente {
    const diretorioDoProjeto = opcoes.diretorioDoProjeto ?? process.cwd()
    const diretorioHome = opcoes.diretorioHome ?? homedir()
    const ambienteDoProcesso = opcoes.ambienteDoProcesso ?? process.env
    const caminhoGlobal = join(diretorioHome, '.config', 'hivecode', '.env')
    const caminhoDoProjeto = join(diretorioDoProjeto, '.env')
    const valoresGlobais = lerArquivoEnvSeExistir(caminhoGlobal)
    const valoresDoProjeto = lerArquivoEnvSeExistir(caminhoDoProjeto)
    const combinados: Record<string, string> = { ...valoresGlobais, ...valoresDoProjeto }
    return new LeitorDeChavesDeAmbiente(
      combinados,
      ambienteDoProcesso,
      opcoes.chavesSincronizadas ?? {},
    )
  }

  registrarChavesSincronizadas(chaves: Readonly<Record<string, string>>): void {
    for (const [variavel, valor] of Object.entries(chaves)) {
      const limpo = obterValorNaoVazio(valor)
      if (limpo) {
        this.chavesSincronizadas[variavel] = limpo
        this.segredosRegistrados.add(limpo)
      }
    }
  }

  possuiChaveEmEnv(variavelDaChave: string): boolean {
    return (
      obterValorNaoVazio(this.ambienteDoProcesso[variavelDaChave]) !== undefined ||
      obterValorNaoVazio(this.valoresDeArquivo[variavelDaChave]) !== undefined
    )
  }

  obterChave(variavelDaChave: string): string | undefined {
    const doProcesso = obterValorNaoVazio(this.ambienteDoProcesso[variavelDaChave])
    if (doProcesso) {
      this.segredosRegistrados.add(doProcesso)
      return doProcesso
    }
    return (
      obterValorNaoVazio(this.valoresDeArquivo[variavelDaChave]) ??
      obterValorNaoVazio(this.chavesSincronizadas[variavelDaChave])
    )
  }

  listarSegredosConhecidos(): readonly string[] {
    return Array.from(this.segredosRegistrados)
  }
}
