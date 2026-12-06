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
  perfilWeb: z.enum(['local', 'producao']).optional(),
  exigirConta: z.boolean().optional(),
  diasMaximoOffline: z.number().int().positive().max(365).optional(),
  sincronizarSessoes: z.boolean().optional(),
  consentiuRelatorio: z.boolean().optional(),
})

type DadosValidados = z.infer<typeof EsquemaDeConfiguracaoDeUsuario>

function extrasDeConta(d: DadosValidados): Partial<ConfiguracaoDeUsuario> {
  return {
    ...(d.exigirConta !== undefined ? { exigirConta: d.exigirConta } : {}),
    ...(d.diasMaximoOffline !== undefined ? { diasMaximoOffline: d.diasMaximoOffline } : {}),
    ...(d.sincronizarSessoes !== undefined ? { sincronizarSessoes: d.sincronizarSessoes } : {}),
    ...(d.consentiuRelatorio !== undefined ? { consentiuRelatorio: d.consentiuRelatorio } : {}),
  }
}

function montarConfiguracaoDeUsuario(d: DadosValidados): ConfiguracaoDeUsuario {
  const padrao = CONFIGURACAO_DE_USUARIO_PADRAO
  const extras: Partial<ConfiguracaoDeUsuario> = {
    ...(d.tema !== undefined ? { tema: d.tema } : {}),
    ...(d.limiteDePassos !== undefined ? { limiteDePassos: d.limiteDePassos } : {}),
    ...(d.perfilWeb !== undefined ? { perfilWeb: d.perfilWeb } : {}),
    ...extrasDeConta(d),
  }
  return {
    modoDeFerramentas: d.modoDeFerramentas ?? padrao.modoDeFerramentas,
    animacoes: d.animacoes ?? padrao.animacoes,
    copiarAoSelecionar: d.copiarAoSelecionar ?? padrao.copiarAoSelecionar,
    mouse: d.mouse ?? padrao.mouse,
    perguntarRetomarSessao: d.perguntarRetomarSessao ?? padrao.perguntarRetomarSessao,
    ...extras,
  }
}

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
    const validado = EsquemaDeConfiguracaoDeUsuario.safeParse(
      JSON.parse(readFileSync(caminho, 'utf8')),
    )
    return validado.success
      ? montarConfiguracaoDeUsuario(validado.data)
      : CONFIGURACAO_DE_USUARIO_PADRAO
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
