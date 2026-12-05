import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import {
  CONFIGURACAO_DE_USUARIO_PADRAO,
  type ConfiguracaoDeUsuario,
} from '@/dominio/configuracao/ConfiguracaoDeUsuario'

const EsquemaDeConfiguracaoDeUsuario = z.object({
  modoDeFerramentas: z.enum(['resumido', 'completo']).optional(),
  animacoes: z.enum(['completas', 'reduzidas', 'nenhuma']).optional(),
  tema: z.string().trim().min(1).optional(),
  copiarAoSelecionar: z.boolean().optional(),
  mouse: z.boolean().optional(),
  perguntarRetomarSessao: z.boolean().optional(),
  limiteDePassos: z.number().int().positive().max(100).optional(),
})

export function obterCaminhoPadraoDeConfiguracaoDeUsuario(diretorioHome?: string): string {
  const base = diretorioHome ?? homedir()
  return join(base, '.config', 'hivecode', 'config.json')
}

export function carregarConfiguracaoDeUsuario(diretorioHome?: string): ConfiguracaoDeUsuario {
  const caminho = obterCaminhoPadraoDeConfiguracaoDeUsuario(diretorioHome)
  if (!existsSync(caminho)) {
    return CONFIGURACAO_DE_USUARIO_PADRAO
  }
  try {
    const bruto: unknown = JSON.parse(readFileSync(caminho, 'utf8'))
    const validado = EsquemaDeConfiguracaoDeUsuario.safeParse(bruto)
    if (!validado.success) {
      return CONFIGURACAO_DE_USUARIO_PADRAO
    }
    const d = validado.data
    return {
      modoDeFerramentas: d.modoDeFerramentas ?? CONFIGURACAO_DE_USUARIO_PADRAO.modoDeFerramentas,
      animacoes: d.animacoes ?? CONFIGURACAO_DE_USUARIO_PADRAO.animacoes,
      copiarAoSelecionar: d.copiarAoSelecionar ?? CONFIGURACAO_DE_USUARIO_PADRAO.copiarAoSelecionar,
      mouse: d.mouse ?? CONFIGURACAO_DE_USUARIO_PADRAO.mouse,
      perguntarRetomarSessao:
        d.perguntarRetomarSessao ?? CONFIGURACAO_DE_USUARIO_PADRAO.perguntarRetomarSessao,
      ...(d.tema !== undefined ? { tema: d.tema } : {}),
      ...(d.limiteDePassos !== undefined ? { limiteDePassos: d.limiteDePassos } : {}),
    }
  } catch {
    return CONFIGURACAO_DE_USUARIO_PADRAO
  }
}

export function salvarConfiguracaoDeUsuario(
  atualizacao: Partial<ConfiguracaoDeUsuario>,
  diretorioHome?: string,
): ConfiguracaoDeUsuario {
  const atual = carregarConfiguracaoDeUsuario(diretorioHome)
  const mesclada: ConfiguracaoDeUsuario = { ...atual, ...atualizacao }
  const caminho = obterCaminhoPadraoDeConfiguracaoDeUsuario(diretorioHome)
  mkdirSync(dirname(caminho), { recursive: true })
  writeFileSync(caminho, `${JSON.stringify(mesclada, null, 2)}\n`, 'utf8')
  return mesclada
}
