import type { ProvedorSincronizadoDaWeb } from '@/dominio/conta/CredencialDeDispositivo'
import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'

export type OrigemDoProvedor = 'web' | 'env' | 'arquivo'

export type ConfiguracaoSincronizadaLocal = {
  readonly versao: string
  readonly etag?: string
  readonly sincronizadoEmUtc: string
  readonly provedores: readonly ProvedorSincronizadoDaWeb[]
}

export function derivarVariavelDeChaveWeb(slug: string): string {
  const normalizado = slug
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
  return `HIVECODE_WEB_${normalizado}_API_KEY`
}

export function extrairMapaDeChavesSincronizadas(
  sincronizados: readonly ProvedorSincronizadoDaWeb[],
  locais: readonly ConfiguracaoDeProvedor[],
): Readonly<Record<string, string>> {
  const variaveisLocais = new Map(locais.map((item) => [item.id, item.variavelDaChave]))
  const mapa: Record<string, string> = {}
  for (const item of sincronizados) {
    const variavel = variaveisLocais.get(item.slug) ?? derivarVariavelDeChaveWeb(item.slug)
    mapa[variavel] = item.chave
  }
  return mapa
}

function converterProvedorDaWeb(
  web: ProvedorSincronizadoDaWeb,
  localExistente: ConfiguracaoDeProvedor | undefined,
  temChaveNoEnv: boolean,
): ConfiguracaoDeProvedor {
  const variavelDaChave = localExistente?.variavelDaChave ?? derivarVariavelDeChaveWeb(web.slug)
  return {
    id: web.slug,
    urlBase: web.urlBase,
    modelo: web.modelo,
    variavelDaChave,
    prioridade: web.prioridade,
    tipoDeCota: localExistente?.tipoDeCota ?? 'dia',
    privacidade: web.privacidade === 'nao_treina' ? 'nao_treina' : 'pode_treinar',
    ligado: web.ligado,
    suportaFerramentas: web.suportaFerramentas,
    ...(web.contexto !== undefined
      ? { limiteDeContexto: web.contexto }
      : localExistente?.limiteDeContexto !== undefined
        ? { limiteDeContexto: localExistente.limiteDeContexto }
        : {}),
    ...(localExistente?.qualidade !== undefined ? { qualidade: localExistente.qualidade } : {}),
    ...(localExistente?.limiteDeTokensPorRequisicao !== undefined
      ? { limiteDeTokensPorRequisicao: localExistente.limiteDeTokensPorRequisicao }
      : {}),
    ...(localExistente?.limiteDeTokensPorMinuto !== undefined
      ? { limiteDeTokensPorMinuto: localExistente.limiteDeTokensPorMinuto }
      : {}),
    origem: temChaveNoEnv ? 'env' : 'web',
  }
}

export function mesclarProvedoresComSincronizacao(
  locais: readonly ConfiguracaoDeProvedor[],
  sincronizados: readonly ProvedorSincronizadoDaWeb[],
  possuiChaveNoEnv: (variavel: string) => boolean,
): readonly ConfiguracaoDeProvedor[] {
  const mapaLocais = new Map(locais.map((item) => [item.id, item]))
  const idsDaWeb = new Set(sincronizados.map((item) => item.slug))

  const vindosDaWeb = sincronizados.map((web) => {
    const local = mapaLocais.get(web.slug)
    const variavel = local?.variavelDaChave ?? derivarVariavelDeChaveWeb(web.slug)
    return converterProvedorDaWeb(web, local, possuiChaveNoEnv(variavel))
  })

  const deslocamento = vindosDaWeb.length
  const extrasLocais = locais
    .filter((item) => !idsDaWeb.has(item.id))
    .map((item, indice) => ({
      ...item,
      prioridade: deslocamento > 0 ? deslocamento + indice + 1 : item.prioridade,
      origem: (possuiChaveNoEnv(item.variavelDaChave) ? 'env' : 'arquivo') as OrigemDoProvedor,
    }))

  return [...vindosDaWeb, ...extrasLocais].sort((a, b) => a.prioridade - b.prioridade)
}
