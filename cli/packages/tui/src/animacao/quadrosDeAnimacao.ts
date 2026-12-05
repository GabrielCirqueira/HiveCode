import type { ModoDeAnimacoes } from '@hivecode/core'

export type ConjuntoDeSpinner = 'braille' | 'orbita' | 'ascii'

export const QUADROS_BRAILLE = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'] as const
const QUADROS_ORBITA = ['◐', '◓', '◑', '◒'] as const
export const QUADROS_ASCII = ['|', '/', '-', '\\'] as const

const VERBOS_PADRAO = ['Pensando', 'Analisando', 'Lendo', 'Planejando', 'Escrevendo'] as const

export function resolverModoDeAnimacao(
  configurado: ModoDeAnimacoes,
  ambiente: Readonly<Record<string, string | undefined>>,
): ModoDeAnimacoes {
  if (ambiente.HIVECODE_SEM_ANIMACAO === '1' || ambiente.NO_COLOR !== undefined) {
    return 'nenhuma'
  }
  return configurado
}

export function obterIntervaloDeAnimacaoMs(modo: ModoDeAnimacoes): number | undefined {
  if (modo === 'nenhuma') {
    return undefined
  }
  return modo === 'reduzidas' ? 250 : 83
}

export function obterQuadroDoSpinner(
  quadro: number,
  conjunto: ConjuntoDeSpinner,
  suportaUnicode: boolean,
): string {
  const lista =
    !suportaUnicode || conjunto === 'ascii'
      ? QUADROS_ASCII
      : conjunto === 'orbita'
        ? QUADROS_ORBITA
        : QUADROS_BRAILLE
  if (quadro < 0) {
    return lista[0]
  }
  return lista[quadro % lista.length] ?? lista[0]
}

export type LetraComBrilho = {
  readonly id: string
  readonly caractere: string
  readonly destaque: boolean
}

export function calcularBrilhoDoTexto(
  texto: string,
  quadro: number,
  animado: boolean,
): readonly LetraComBrilho[] {
  const letras = Array.from(texto)
  const posicao = animado && letras.length > 0 ? quadro % (letras.length + 4) : -1
  return letras.map((caractere, indice) => ({
    id: `brilho-${indice}`,
    caractere,
    destaque: animado && (indice === posicao || indice === posicao - 1),
  }))
}

export function escolherVerboRotativo(
  indiceDeTroca: number,
  anterior?: string,
  verbos: readonly string[] = VERBOS_PADRAO,
): string {
  if (verbos.length === 0) {
    return 'Pensando'
  }
  const escolhido = verbos[Math.abs(indiceDeTroca) % verbos.length] ?? verbos[0] ?? 'Pensando'
  if (anterior !== undefined && escolhido === anterior && verbos.length > 1) {
    return verbos[(Math.abs(indiceDeTroca) + 1) % verbos.length] ?? escolhido
  }
  return escolhido
}

function formatarQuantidadeDeTokens(tokens: number): string {
  if (tokens < 1_000) {
    return `${Math.max(0, Math.round(tokens))} tokens`
  }
  const milhares = (tokens / 1_000).toFixed(1).replace('.', ',')
  return `${milhares}k tokens`
}

export function formatarContadorDeAtividade(
  segundos: number,
  tokens: number,
  separador: string,
  suportaUnicode: boolean,
): string {
  if (segundos < 3) {
    return ''
  }
  const tempo = `${Math.floor(segundos)}s`
  if (tokens <= 0) {
    return tempo
  }
  const seta = suportaUnicode ? '↓' : 'v'
  return `${tempo} ${separador} ${seta} ${formatarQuantidadeDeTokens(tokens)}`
}

export function formatarBarraDePasso(
  passoAtual: number,
  limiteDePassos: number,
  suportaUnicode: boolean,
): string {
  if (passoAtual <= 0 || limiteDePassos <= 0) {
    return ''
  }
  const largura = 8
  const proporcao = Math.min(1, passoAtual / limiteDePassos)
  const preenchidos = Math.max(1, Math.round(proporcao * largura))
  const cheio = suportaUnicode ? '━' : '#'
  const vazio = suportaUnicode ? '░' : '.'
  const barra = `${cheio.repeat(preenchidos)}${vazio.repeat(Math.max(0, largura - preenchidos))}`
  return `passo ${passoAtual}/${limiteDePassos} ${barra}`
}
