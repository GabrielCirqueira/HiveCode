import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ConfiguracaoDeVerificacao, PreferenciasSincronizadas } from '@hivecode/core'

function caminhoDasPreferenciasDaWeb(diretorioHome: string): string {
  return join(diretorioHome, '.config', 'hivecode', 'preferencias-web.json')
}

export function gravarPreferenciasDaWeb(
  diretorioHome: string,
  preferencias: PreferenciasSincronizadas,
): void {
  const caminho = caminhoDasPreferenciasDaWeb(diretorioHome)
  mkdirSync(join(diretorioHome, '.config', 'hivecode'), { recursive: true })
  writeFileSync(caminho, `${JSON.stringify(preferencias)}\n`, { mode: 0o600 })
}

export function verificacaoDaWeb(
  quando: PreferenciasSincronizadas['verificacaoQuando'],
): ConfiguracaoDeVerificacao | undefined {
  if (!quando) {
    return undefined
  }
  return { comandos: [], quando, tempoLimiteMs: 180_000, rodadasDeCorrecao: 2 }
}

export function lerPreferenciasDaWeb(diretorioHome: string): PreferenciasSincronizadas {
  const caminho = caminhoDasPreferenciasDaWeb(diretorioHome)
  if (!existsSync(caminho)) {
    return {}
  }
  try {
    const lido: unknown = JSON.parse(readFileSync(caminho, 'utf8'))
    if (!lido || typeof lido !== 'object' || Array.isArray(lido)) {
      return {}
    }
    return lido as PreferenciasSincronizadas
  } catch (erro) {
    void erro
    return {}
  }
}
