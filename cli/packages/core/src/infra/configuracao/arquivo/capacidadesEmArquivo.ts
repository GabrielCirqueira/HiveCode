import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { z } from 'zod'
import type {
  CapacidadeDeProvedor,
  MapaDeCapacidades,
} from '@/dominio/provedores/CapacidadeDeProvedor'

const EsquemaDeCapacidade = z.object({
  suportaFerramentas: z.boolean(),
  suportaStreaming: z.boolean(),
  latenciaMs: z.number().nonnegative(),
  modeloTestado: z.string().min(1),
  testadoEm: z.string().min(1),
  erro: z.string().optional(),
})

const EsquemaDoMapaDeCapacidades = z.object({
  provedores: z.record(z.string(), EsquemaDeCapacidade),
})

function normalizarCapacidade(item: z.infer<typeof EsquemaDeCapacidade>): CapacidadeDeProvedor {
  return {
    suportaFerramentas: item.suportaFerramentas,
    suportaStreaming: item.suportaStreaming,
    latenciaMs: item.latenciaMs,
    modeloTestado: item.modeloTestado,
    testadoEm: item.testadoEm,
    ...(item.erro !== undefined ? { erro: item.erro } : {}),
  }
}

export function obterCaminhoPadraoDeCapacidades(diretorioHome?: string): string {
  const base = diretorioHome ?? homedir()
  return join(base, '.config', 'hivecode', 'capacidades.json')
}

export function carregarCapacidadesDeArquivo(caminho: string): MapaDeCapacidades {
  if (!existsSync(caminho)) {
    return { provedores: {} }
  }
  try {
    const bruto: unknown = JSON.parse(readFileSync(caminho, 'utf8'))
    const validado = EsquemaDoMapaDeCapacidades.safeParse(bruto)
    if (!validado.success) {
      return { provedores: {} }
    }
    const normalizados: Record<string, CapacidadeDeProvedor> = {}
    for (const [id, item] of Object.entries(validado.data.provedores)) {
      normalizados[id] = normalizarCapacidade(item)
    }
    return { provedores: normalizados }
  } catch {
    return { provedores: {} }
  }
}

export function salvarCapacidadesEmArquivo(caminho: string, capacidades: MapaDeCapacidades): void {
  mkdirSync(dirname(caminho), { recursive: true })
  writeFileSync(caminho, `${JSON.stringify(capacidades, null, 2)}\n`, 'utf8')
}
