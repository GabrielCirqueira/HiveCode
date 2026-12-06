import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import type { ConfiguracaoSincronizadaLocal } from '@/dominio/conta/ConfiguracaoSincronizada'
import type { PerfilDeServidor } from '@/dominio/conta/CredencialDeDispositivo'
import { ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
import type { ArmazemDeChavesSincronizadas } from '@/portas/conta/ArmazemDeChavesSincronizadas'

const EsquemaProvedorSalvo = z.object({
  slug: z.string().min(1),
  urlBase: z.string().min(1),
  formato: z.enum(['openai', 'gemini', 'cohere']),
  modelo: z.string().min(1),
  chave: z.string().min(1),
  prioridade: z.number().int().positive(),
  ligado: z.boolean(),
  privacidade: z.enum(['nao_treina', 'pode_treinar', 'exige_aceite']),
  suportaFerramentas: z.boolean(),
  contexto: z.number().int().positive().optional(),
})

const EsquemaConfiguracaoSalva = z.object({
  versao: z.string().min(1),
  etag: z.string().optional(),
  sincronizadoEmUtc: z.string().min(1),
  provedores: z.array(EsquemaProvedorSalvo),
})

export function obterCaminhoDeChavesSincronizadas(
  perfil: PerfilDeServidor,
  diretorioHome?: string,
): string {
  return join(diretorioHome ?? homedir(), '.config', 'hivecode', `chaves.${perfil}.json`)
}

function garantirPermissaoRestrita(caminho: string): void {
  if (process.platform === 'win32') {
    return
  }
  const modo = statSync(caminho).mode & 0o777
  if ((modo & 0o077) !== 0) {
    throw ErroDeServidorWeb.permissaoInsegura(caminho)
  }
}

export class ArmazemDeChavesSincronizadasEmArquivo implements ArmazemDeChavesSincronizadas {
  private readonly diretorioHome: string

  constructor(diretorioHome?: string) {
    this.diretorioHome = diretorioHome ?? homedir()
  }

  carregar(perfil: PerfilDeServidor): ConfiguracaoSincronizadaLocal | undefined {
    const caminho = obterCaminhoDeChavesSincronizadas(perfil, this.diretorioHome)
    if (!existsSync(caminho)) {
      return undefined
    }
    garantirPermissaoRestrita(caminho)
    try {
      const analisado = EsquemaConfiguracaoSalva.safeParse(
        JSON.parse(readFileSync(caminho, 'utf8')),
      )
      if (!analisado.success) {
        return undefined
      }
      const d = analisado.data
      return {
        versao: d.versao,
        sincronizadoEmUtc: d.sincronizadoEmUtc,
        ...(d.etag !== undefined ? { etag: d.etag } : {}),
        provedores: d.provedores.map((p) => ({
          slug: p.slug,
          urlBase: p.urlBase,
          formato: p.formato,
          modelo: p.modelo,
          chave: p.chave,
          prioridade: p.prioridade,
          ligado: p.ligado,
          privacidade: p.privacidade,
          suportaFerramentas: p.suportaFerramentas,
          ...(p.contexto !== undefined ? { contexto: p.contexto } : {}),
        })),
      }
    } catch {
      return undefined
    }
  }

  salvar(perfil: PerfilDeServidor, configuracao: ConfiguracaoSincronizadaLocal): void {
    const caminho = obterCaminhoDeChavesSincronizadas(perfil, this.diretorioHome)
    mkdirSync(dirname(caminho), { recursive: true, mode: 0o700 })
    writeFileSync(caminho, `${JSON.stringify(configuracao, null, 2)}\n`, {
      encoding: 'utf8',
      mode: 0o600,
    })
    if (process.platform !== 'win32') {
      chmodSync(caminho, 0o600)
    }
  }

  remover(perfil: PerfilDeServidor): void {
    const caminho = obterCaminhoDeChavesSincronizadas(perfil, this.diretorioHome)
    if (existsSync(caminho)) {
      rmSync(caminho, { force: true })
    }
  }
}
