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
import type {
  CredencialDeDispositivo,
  PerfilDeServidor,
} from '@/dominio/conta/CredencialDeDispositivo'
import { ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
import type { ArmazemDeCredenciais } from '@/portas/conta/ArmazemDeCredenciais'

const MODO_SOMENTE_DONO = 0o600
const MASCARA_OUTROS_PERMISSOES = 0o077

const EsquemaCredencial = z.object({
  perfil: z.enum(['local', 'producao']),
  urlServidor: z.string().min(1),
  credencial: z.string().startsWith('hvc_'),
  email: z.string().email(),
  dispositivoUuid: z.string().min(1),
  nomeDispositivo: z.string().min(1),
  vinculadoEmUtc: z.string().min(1),
  ultimaSincronizacaoEmUtc: z.string().min(1).optional(),
})

export function obterCaminhoDeCredenciais(
  perfil: PerfilDeServidor,
  diretorioHome?: string,
): string {
  const base = diretorioHome ?? homedir()
  return join(base, '.config', 'hivecode', `credenciais.${perfil}.json`)
}

export class ArmazemDeCredenciaisEmArquivo implements ArmazemDeCredenciais {
  private readonly diretorioHome?: string

  constructor(diretorioHome?: string) {
    if (diretorioHome !== undefined) {
      this.diretorioHome = diretorioHome
    }
  }

  carregar(perfil: PerfilDeServidor): CredencialDeDispositivo | undefined {
    const caminho = obterCaminhoDeCredenciais(perfil, this.diretorioHome)
    if (!existsSync(caminho)) {
      return undefined
    }
    this.garantirPermissaoRestrita(caminho)
    try {
      const bruto: unknown = JSON.parse(readFileSync(caminho, 'utf8'))
      const validado = EsquemaCredencial.safeParse(bruto)
      if (!validado.success) {
        return undefined
      }
      const d = validado.data
      return {
        perfil: d.perfil,
        urlServidor: d.urlServidor,
        credencial: d.credencial,
        email: d.email,
        dispositivoUuid: d.dispositivoUuid,
        nomeDispositivo: d.nomeDispositivo,
        vinculadoEmUtc: d.vinculadoEmUtc,
        ...(d.ultimaSincronizacaoEmUtc !== undefined
          ? { ultimaSincronizacaoEmUtc: d.ultimaSincronizacaoEmUtc }
          : {}),
      }
    } catch {
      return undefined
    }
  }

  salvar(credencial: CredencialDeDispositivo): void {
    const caminho = obterCaminhoDeCredenciais(credencial.perfil, this.diretorioHome)
    mkdirSync(dirname(caminho), { recursive: true, mode: 0o700 })
    writeFileSync(caminho, `${JSON.stringify(credencial, null, 2)}\n`, {
      encoding: 'utf8',
      mode: MODO_SOMENTE_DONO,
    })
    if (process.platform !== 'win32') {
      chmodSync(caminho, MODO_SOMENTE_DONO)
    }
  }

  remover(perfil: PerfilDeServidor): void {
    const caminho = obterCaminhoDeCredenciais(perfil, this.diretorioHome)
    if (existsSync(caminho)) {
      rmSync(caminho, { force: true })
    }
  }

  private garantirPermissaoRestrita(caminho: string): void {
    if (process.platform === 'win32') {
      return
    }
    const info = statSync(caminho)
    if ((info.mode & MASCARA_OUTROS_PERMISSOES) !== 0) {
      throw ErroDeServidorWeb.permissaoInsegura(caminho)
    }
  }
}
