export type PreferenciasSincronizadas = {
  readonly verificacaoQuando?: 'apos_editar' | 'nunca'
  readonly limiteDePassos?: number
  readonly idioma?: 'pt' | 'en'
  readonly sincronizarSessoes?: boolean
  readonly relatorioExcluir?: readonly string[]
  readonly aprovacaoDeLeitura?: 'perguntar' | 'sempre' | 'nunca'
}

type OrigemDePreferencia = 'projeto' | 'web' | 'padrao'

export type PreferenciaResolvida = {
  readonly chave: keyof PreferenciasSincronizadas
  readonly valor: string
  readonly origem: OrigemDePreferencia
}

const PADROES: Record<keyof PreferenciasSincronizadas, string> = {
  verificacaoQuando: 'apos_editar',
  limiteDePassos: '25',
  idioma: 'pt',
  sincronizarSessoes: 'on',
  relatorioExcluir: '',
  aprovacaoDeLeitura: 'perguntar',
}

function texto(valor: unknown, padrao: string): string {
  if (valor === undefined) {
    return padrao
  }
  if (typeof valor === 'boolean') {
    return valor ? 'on' : 'off'
  }
  if (Array.isArray(valor)) {
    return valor.join(',')
  }
  return String(valor)
}

export function resolverPreferencias(
  projeto: PreferenciasSincronizadas,
  web: PreferenciasSincronizadas,
): readonly PreferenciaResolvida[] {
  const chaves = Object.keys(PADROES) as (keyof PreferenciasSincronizadas)[]
  return chaves.map((chave) => {
    const doProjeto = projeto[chave]
    const daWeb = web[chave]
    const origem: OrigemDePreferencia =
      doProjeto !== undefined ? 'projeto' : daWeb !== undefined ? 'web' : 'padrao'
    const valor = doProjeto !== undefined ? doProjeto : daWeb
    return { chave, valor: texto(valor, PADROES[chave]), origem }
  })
}
