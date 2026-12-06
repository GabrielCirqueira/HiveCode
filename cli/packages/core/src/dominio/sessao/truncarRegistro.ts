import type { RegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'

export const LIMITE_DE_BYTES_DO_REGISTRO = 256 * 1024
const TETO_DE_ENCOLHIMENTO = 5

function encolherTexto(texto: string, teto: number): string {
  if (Buffer.byteLength(texto) <= teto) {
    return texto
  }
  const metade = Math.max(32, Math.floor(teto / 2))
  return `${texto.slice(0, metade)}\n…[truncado]…\n${texto.slice(-metade)}`
}

function encolherValor(valor: unknown, tetoDoTexto: number): unknown {
  if (typeof valor === 'string') {
    return encolherTexto(valor, tetoDoTexto)
  }
  if (Array.isArray(valor)) {
    return valor.map((item) => encolherValor(item, tetoDoTexto))
  }
  if (valor !== null && typeof valor === 'object') {
    const saida: Record<string, unknown> = {}
    for (const [chave, item] of Object.entries(valor)) {
      saida[chave] = encolherValor(item, tetoDoTexto)
    }
    return saida
  }
  return valor
}

export function truncarRegistro(registro: RegistroDeSessao): RegistroDeSessao {
  const bytesOriginais = Buffer.byteLength(JSON.stringify(registro))
  if (bytesOriginais <= LIMITE_DE_BYTES_DO_REGISTRO) {
    return registro
  }
  let dados: RegistroDeSessao['dados'] = registro.dados
  let teto = 8_000
  for (let tentativa = 0; tentativa < TETO_DE_ENCOLHIMENTO; tentativa += 1) {
    dados = encolherValor(dados, teto) as RegistroDeSessao['dados']
    const candidato = { ...registro, dados, truncado: true, bytesOriginais } as RegistroDeSessao
    if (Buffer.byteLength(JSON.stringify(candidato)) <= LIMITE_DE_BYTES_DO_REGISTRO) {
      return candidato
    }
    teto = Math.max(64, Math.floor(teto / 4))
  }
  return { ...registro, dados, truncado: true, bytesOriginais } as RegistroDeSessao
}
