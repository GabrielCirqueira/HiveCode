import type { PreferenciasSincronizadas } from '@/dominio/configuracao/PreferenciasDoCli'

export type PerfilDeServidor = 'local' | 'producao'

export type CredencialDeDispositivo = {
  readonly perfil: PerfilDeServidor
  readonly urlServidor: string
  readonly credencial: string
  readonly email: string
  readonly dispositivoUuid: string
  readonly nomeDispositivo: string
  readonly vinculadoEmUtc: string
  readonly ultimaSincronizacaoEmUtc?: string
}

export type PedidoDePareamento = {
  readonly token: string
  readonly nome: string
  readonly sistema: string
  readonly versaoDoCli: string
}

export type ResultadoDePareamento = {
  readonly credencial: string
  readonly email: string
  readonly dispositivoUuid: string
  readonly nomeDispositivo: string
}

export type RespostaDeDispositivoAtual = {
  readonly dispositivoUuid: string
  readonly nomeDispositivo: string
  readonly sistema: string
  readonly versaoDoCli: string
  readonly email: string
  readonly nomeConta: string
}

export type RespostaDeSaudeWeb = {
  readonly versao: string
  readonly ambiente: string
  readonly apiVersao: string
  readonly versaoMinimaCli?: string
  readonly agoraUtc?: string
}

export type ProvedorSincronizadoDaWeb = {
  readonly slug: string
  readonly urlBase: string
  readonly formato: 'openai' | 'gemini' | 'cohere'
  readonly modelo: string
  readonly chave: string
  readonly prioridade: number
  readonly ligado: boolean
  readonly privacidade: 'nao_treina' | 'pode_treinar' | 'exige_aceite'
  readonly suportaFerramentas: boolean
  readonly contexto?: number
}

export type ResultadoDeConfiguracaoWeb =
  | { readonly tipo: 'sem_mudanca'; readonly etag?: string }
  | {
      readonly tipo: 'atualizada'
      readonly versao: string
      readonly etag?: string
      readonly provedores: readonly ProvedorSincronizadoDaWeb[]
      readonly preferencias?: PreferenciasSincronizadas
    }

const PADRAO_TOKEN_VINCULACAO = /^HIVE-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/i
const HOSTS_HTTP_PERMITIDOS = new Set(['localhost', '127.0.0.1', '[::1]', '::1'])
const URL_PADRAO_LOCAL = 'http://localhost:8010'
const URL_PADRAO_PRODUCAO = 'https://hivecode.dev'

export function validarFormatoTokenDeVinculacao(token: string): boolean {
  return PADRAO_TOKEN_VINCULACAO.test(token.trim())
}

export function normalizarTokenDeVinculacao(token: string): string {
  return token.trim().toUpperCase()
}

export function resolverUrlPadraoDoPerfil(perfil: PerfilDeServidor, urlAmbiente?: string): string {
  if (urlAmbiente && urlAmbiente.trim().length > 0) {
    return urlAmbiente.trim().replace(/\/+$/, '')
  }
  return perfil === 'local' ? URL_PADRAO_LOCAL : URL_PADRAO_PRODUCAO
}

export function validarUrlDeServidor(
  urlBruta: string,
):
  | { readonly ok: true; readonly urlNormalizada: string }
  | { readonly ok: false; readonly motivo: string } {
  try {
    const analisada = new URL(urlBruta.trim())
    if (analisada.protocol === 'https:') {
      return { ok: true, urlNormalizada: analisada.origin + analisada.pathname.replace(/\/+$/, '') }
    }
    if (analisada.protocol === 'http:' && HOSTS_HTTP_PERMITIDOS.has(analisada.hostname)) {
      return { ok: true, urlNormalizada: analisada.origin + analisada.pathname.replace(/\/+$/, '') }
    }
    return {
      ok: false,
      motivo:
        'Por segurança, HTTP sem TLS só é permitido para localhost, 127.0.0.1 ou [::1]. Use HTTPS para servidores remotos.',
    }
  } catch {
    return { ok: false, motivo: `URL de servidor inválida: "${urlBruta}".` }
  }
}

export function validarUrlParaPerfil(
  perfil: PerfilDeServidor,
  urlBruta: string,
):
  | { readonly ok: true; readonly urlNormalizada: string }
  | { readonly ok: false; readonly motivo: string } {
  const base = validarUrlDeServidor(urlBruta)
  if (!base.ok) {
    return base
  }
  const analisada = new URL(base.urlNormalizada)
  const local = HOSTS_HTTP_PERMITIDOS.has(analisada.hostname)
  if (perfil === 'producao' && (analisada.protocol !== 'https:' || local)) {
    return {
      ok: false,
      motivo: 'O perfil de produção exige HTTPS em um servidor que não seja localhost.',
    }
  }
  if (perfil === 'local' && !local) {
    return {
      ok: false,
      motivo: 'O perfil local só aceita localhost. Use --perfil producao para um servidor remoto.',
    }
  }
  return base
}
