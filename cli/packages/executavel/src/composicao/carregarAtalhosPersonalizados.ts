import { readFileSync } from 'node:fs'
import { join } from 'node:path'

function tentarLerJson(caminho: string): unknown {
  try {
    return JSON.parse(readFileSync(caminho, 'utf8')) as unknown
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
