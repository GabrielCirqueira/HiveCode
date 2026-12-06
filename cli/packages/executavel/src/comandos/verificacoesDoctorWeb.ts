import {
  type PerfilDeServidor,
  type ProvedorSincronizadoDaWeb,
  type RespostaDeSaudeWeb,
  VERSAO_DO_HIVECODE,
} from '@hivecode/core'

const LIMITE_DESVIO_RELOGIO_SEGUNDOS = 300
const TIMEOUT_TESTE_PROVEDOR_MS = 5_000

export type ItemDeVerificacaoWeb = {
  readonly ok: boolean
  readonly titulo: string
  readonly detalhe: string
  readonly correcao?: string
}

function compararVersoes(atual: string, minima: string): number {
  const pa = atual.split('.').map((n) => Number.parseInt(n, 10) || 0)
  const pb = minima.split('.').map((n) => Number.parseInt(n, 10) || 0)
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (diff !== 0) return diff
  }
  return 0
}

export function verificarTls(perfil: PerfilDeServidor, url: string): ItemDeVerificacaoWeb {
  const ehLocal =
    url.startsWith('http://localhost') ||
    url.startsWith('http://127.0.0.1') ||
    url.startsWith('http://[::1]')
  if (url.startsWith('https://')) {
    return { ok: true, titulo: 'TLS / HTTPS', detalhe: `Conexão segura ativa (${url}).` }
  }
  if (perfil === 'local' && ehLocal) {
    return { ok: true, titulo: 'TLS / HTTPS', detalhe: `HTTP permitido em perfil local (${url}).` }
  }
  return {
    ok: false,
    titulo: 'TLS / HTTPS',
    detalhe: `URL sem HTTPS em perfil "${perfil}": ${url}.`,
    correcao: 'Use uma URL https:// em produção ou altere para --perfil local.',
  }
}

export function verificarRelogio(
  saude: RespostaDeSaudeWeb,
  agoraEmMs: number,
): ItemDeVerificacaoWeb {
  if (!saude.agoraUtc) {
    return {
      ok: true,
      titulo: 'Relógio do sistema',
      detalhe: 'Servidor não informou agoraUtc; verificação ignorada.',
    }
  }
  const servidorMs = Date.parse(saude.agoraUtc)
  if (!Number.isFinite(servidorMs)) {
    return {
      ok: false,
      titulo: 'Relógio do sistema',
      detalhe: `Data inválida devolvida pelo servidor: ${saude.agoraUtc}.`,
      correcao: 'Verifique a configuração de data/hora do servidor web.',
    }
  }
  const desvioSeg = Math.round(Math.abs(agoraEmMs - servidorMs) / 1_000)
  if (desvioSeg > LIMITE_DESVIO_RELOGIO_SEGUNDOS) {
    return {
      ok: false,
      titulo: 'Relógio do sistema',
      detalhe: `Desvio de ${desvioSeg}s em relação ao servidor (máx. ${LIMITE_DESVIO_RELOGIO_SEGUNDOS}s).`,
      correcao: 'Sincronize o relógio do sistema via NTP (ex.: timedatectl set-ntp true).',
    }
  }
  return {
    ok: true,
    titulo: 'Relógio do sistema',
    detalhe: `Coerente com o servidor (desvio ${desvioSeg}s).`,
  }
}

export function verificarCompatibilidade(saude: RespostaDeSaudeWeb): ItemDeVerificacaoWeb {
  if (saude.versaoMinimaCli && compararVersoes(VERSAO_DO_HIVECODE, saude.versaoMinimaCli) < 0) {
    return {
      ok: false,
      titulo: 'Compatibilidade API/CLI',
      detalhe: `CLI ${VERSAO_DO_HIVECODE} abaixo da mínima exigida (${saude.versaoMinimaCli}).`,
      correcao: 'Execute "hivecode atualizar" para instalar a versão compatível.',
    }
  }
  return {
    ok: true,
    titulo: 'Compatibilidade API/CLI',
    detalhe: `API v${saude.apiVersao} · servidor ${saude.versao} · CLI ${VERSAO_DO_HIVECODE}.`,
  }
}

export async function testarProvedorSincronizado(
  provedor: ProvedorSincronizadoDaWeb,
  buscarHttp: typeof fetch,
): Promise<ItemDeVerificacaoWeb> {
  if (!provedor.ligado) {
    return {
      ok: true,
      titulo: `Chave sincronizada (${provedor.slug})`,
      detalhe: 'Desligado no pool da web.',
    }
  }
  const url = `${provedor.urlBase.replace(/\/+$/, '')}/models`
  try {
    const resposta = await buscarHttp(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${provedor.chave}` },
      signal: AbortSignal.timeout(TIMEOUT_TESTE_PROVEDOR_MS),
    })
    if (resposta.ok) {
      return {
        ok: true,
        titulo: `Chave sincronizada (${provedor.slug})`,
        detalhe: `Respondendo (HTTP ${resposta.status}).`,
      }
    }
    return {
      ok: false,
      titulo: `Chave sincronizada (${provedor.slug})`,
      detalhe: `Provedor recusou a chave (HTTP ${resposta.status}).`,
      correcao: 'Revise ou substitua esta chave em /app/chaves e rode "hivecode sincronizar".',
    }
  } catch {
    return {
      ok: false,
      titulo: `Chave sincronizada (${provedor.slug})`,
      detalhe: 'Sem resposta ou timeout ao consultar /models.',
      correcao: 'Verifique sua conexão ou teste novamente com "hivecode doctor".',
    }
  }
}

export function formatarRelatorioWeb(
  perfil: PerfilDeServidor,
  url: string,
  itens: readonly ItemDeVerificacaoWeb[],
): { readonly codigoDeSaida: number; readonly saida: string } {
  const linhas = ['Hivecode Doctor (--web)', `Perfil: ${perfil} · Servidor: ${url}`, '']
  let falhas = 0
  for (const item of itens) {
    linhas.push(`${item.ok ? '✓' : '✗'} ${item.titulo}: ${item.detalhe}`)
    if (!item.ok) {
      falhas += 1
      if (item.correcao) {
        linhas.push(`  → Correção: ${item.correcao}`)
      }
    }
  }
  linhas.push(
    '',
    falhas === 0 ? 'Resumo: conexão web saudável.' : `Resumo: ${falhas} falha(s) encontrada(s).`,
  )
  return { codigoDeSaida: falhas === 0 ? 0 : 1, saida: `${linhas.join('\n')}\n` }
}
