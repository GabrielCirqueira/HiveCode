import type {
  EstadoDaEntrada,
  GatilhoDeSugestao,
  SugestaoDeEntrada,
} from '@tui/entrada/EstadoDaEntrada'
import { substituirFaixaDoTexto } from '@tui/entrada/editarTexto'

export type ComandoSugerivel = {
  readonly nome: string
  readonly descricao: string
  readonly uso: string
}

const LIMITE_DE_SUGESTOES = 6

function localizarInicioDaPalavra(texto: string, cursor: number): number {
  let inicio = cursor
  while (inicio > 0 && !/\s/.test(texto[inicio - 1] ?? ' ')) {
    inicio -= 1
  }
  return inicio
}

export function detectarGatilhoDeSugestao(
  texto: string,
  cursor: number,
): GatilhoDeSugestao | undefined {
  const inicio = localizarInicioDaPalavra(texto, cursor)
  const palavra = texto.slice(inicio, cursor)
  if (palavra.startsWith('@')) {
    return { tipo: 'arquivo', consulta: palavra.slice(1), inicio, fim: cursor }
  }
  const ehPrimeiraPalavra = texto.slice(0, inicio).trim().length === 0
  if (palavra.startsWith('/') && ehPrimeiraPalavra && inicio === 0) {
    return { tipo: 'comando', consulta: palavra.slice(1).toLowerCase(), inicio, fim: cursor }
  }
  return undefined
}

export function sugerirComandos(
  consulta: string,
  comandos: readonly ComandoSugerivel[],
): readonly SugestaoDeEntrada[] {
  return comandos
    .filter((comando) => comando.nome.toLowerCase().startsWith(consulta))
    .slice(0, LIMITE_DE_SUGESTOES)
    .map((comando) => ({
      id: `comando-${comando.nome}`,
      tipo: 'comando',
      rotulo: `/${comando.nome}`,
      descricao: comando.descricao,
      textoParaInserir: `/${comando.nome} `,
    }))
}

export function montarSugestoesDeArquivo(
  caminhos: readonly string[],
): readonly SugestaoDeEntrada[] {
  return caminhos.slice(0, LIMITE_DE_SUGESTOES).map((caminho) => ({
    id: `arquivo-${caminho}`,
    tipo: 'arquivo',
    rotulo: `@${caminho}`,
    descricao: '',
    textoParaInserir: `@${caminho} `,
  }))
}

export function aceitarSugestaoSelecionada(estado: EstadoDaEntrada): EstadoDaEntrada {
  const sugestao = estado.sugestoes[estado.indiceDaSugestao]
  const gatilho = detectarGatilhoDeSugestao(estado.texto, estado.cursor)
  if (!sugestao || !gatilho) {
    return { ...estado, sugestoes: [], indiceDaSugestao: 0 }
  }
  return substituirFaixaDoTexto(estado, gatilho, sugestao.textoParaInserir)
}

export function moverSelecaoDeSugestao(estado: EstadoDaEntrada, passo: 1 | -1): EstadoDaEntrada {
  const total = estado.sugestoes.length
  if (total === 0) {
    return estado
  }
  return { ...estado, indiceDaSugestao: (estado.indiceDaSugestao + passo + total) % total }
}
