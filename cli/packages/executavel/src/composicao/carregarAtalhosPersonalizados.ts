import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'

const LIMITE_BYTES_ATALHOS = 64 * 1024

const EsquemaAtalhosJson = z.record(
  z.string().min(1),
  z.union([z.string(), z.array(z.string()).max(10)]),
)

function tentarLerJson(caminho: string): unknown {
  try {
    const info = statSync(caminho)
    if (info.size > LIMITE_BYTES_ATALHOS) {
      return { __aviso__: 'Arquivo de atalhos excede o tamanho máximo permitido (64 KB).' }
    }
    const bruto: unknown = JSON.parse(readFileSync(caminho, 'utf8'))
    const validado = EsquemaAtalhosJson.safeParse(bruto)
    return validado.success ? validado.data : bruto
  } catch {
    return undefined
  }
}

export function carregarAtalhosPersonalizados(
  diretorioDoProjeto: string,
  diretorioHome: string,
): unknown {
  const candidatos = [
    join(diretorioDoProjeto, 'atalhos.json'),
    join(diretorioHome, '.config', 'hivecode', 'atalhos.json'),
  ]
  for (const caminho of candidatos) {
    const lido = tentarLerJson(caminho)
    if (lido !== undefined) {
      return lido
    }
  }
  return undefined
}
