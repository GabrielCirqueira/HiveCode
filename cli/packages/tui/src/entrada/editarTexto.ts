import { type EstadoDaEntrada, localizarCursor } from '@tui/entrada/EstadoDaEntrada'

export type DirecaoDoCursor = 'esquerda' | 'direita' | 'inicio' | 'fim' | 'cima' | 'baixo'

function substituirTexto(estado: EstadoDaEntrada, texto: string, cursor: number): EstadoDaEntrada {
  return {
    ...estado,
    texto,
    cursor,
    posicaoNoHistorico: null,
    sugestoes: [],
    indiceDaSugestao: 0,
  }
}

export function inserirTextoNoCursor(estado: EstadoDaEntrada, trecho: string): EstadoDaEntrada {
  if (trecho.length === 0) {
    return estado
  }
  const texto = `${estado.texto.slice(0, estado.cursor)}${trecho}${estado.texto.slice(estado.cursor)}`
  return substituirTexto(estado, texto, estado.cursor + trecho.length)
}

function localizarMarcadorAntesDoCursor(estado: EstadoDaEntrada): string | undefined {
  const antes = estado.texto.slice(0, estado.cursor)
  return estado.colagens.map((c) => c.marcador).find((marcador) => antes.endsWith(marcador))
}

export function apagarAntesDoCursor(estado: EstadoDaEntrada): EstadoDaEntrada {
  if (estado.cursor === 0) {
    return estado
  }
  const marcador = localizarMarcadorAntesDoCursor(estado)
  const tamanho = marcador?.length ?? 1
  const inicio = estado.cursor - tamanho
  const texto = `${estado.texto.slice(0, inicio)}${estado.texto.slice(estado.cursor)}`
  return substituirTexto(estado, texto, inicio)
}

export function apagarDepoisDoCursor(estado: EstadoDaEntrada): EstadoDaEntrada {
  if (estado.cursor >= estado.texto.length) {
    return estado
  }
  const texto = `${estado.texto.slice(0, estado.cursor)}${estado.texto.slice(estado.cursor + 1)}`
  return substituirTexto(estado, texto, estado.cursor)
}

export function substituirFaixaDoTexto(
  estado: EstadoDaEntrada,
  faixa: { readonly inicio: number; readonly fim: number },
  novoTrecho: string,
): EstadoDaEntrada {
  const texto = `${estado.texto.slice(0, faixa.inicio)}${novoTrecho}${estado.texto.slice(faixa.fim)}`
  return substituirTexto(estado, texto, faixa.inicio + novoTrecho.length)
}

function moverVerticalmente(estado: EstadoDaEntrada, passo: -1 | 1): EstadoDaEntrada {
  const linhas = estado.texto.split('\n')
  const { linha, coluna } = localizarCursor(estado.texto, estado.cursor)
  const destino = linha + passo
  if (destino < 0 || destino >= linhas.length) {
    return estado
  }
  const inicioDaLinha = linhas.slice(0, destino).reduce((soma, item) => soma + item.length + 1, 0)
  const novaColuna = Math.min(coluna, linhas[destino]?.length ?? 0)
  return { ...estado, cursor: inicioDaLinha + novaColuna }
}

function moverParaExtremoDaLinha(
  estado: EstadoDaEntrada,
  extremo: 'inicio' | 'fim',
): EstadoDaEntrada {
  const { linha, coluna } = localizarCursor(estado.texto, estado.cursor)
  const tamanho = estado.texto.split('\n')[linha]?.length ?? 0
  const alvo = extremo === 'inicio' ? estado.cursor - coluna : estado.cursor - coluna + tamanho
  return { ...estado, cursor: alvo }
}

export function moverCursor(estado: EstadoDaEntrada, direcao: DirecaoDoCursor): EstadoDaEntrada {
  switch (direcao) {
    case 'esquerda':
      return { ...estado, cursor: Math.max(0, estado.cursor - 1) }
    case 'direita':
      return { ...estado, cursor: Math.min(estado.texto.length, estado.cursor + 1) }
    case 'cima':
      return moverVerticalmente(estado, -1)
    case 'baixo':
      return moverVerticalmente(estado, 1)
    case 'inicio':
    case 'fim':
      return moverParaExtremoDaLinha(estado, direcao)
  }
}

export function limparTextoDaEntrada(estado: EstadoDaEntrada): EstadoDaEntrada {
  return { ...substituirTexto(estado, '', 0), colagens: [], rascunho: '' }
}

export function substituirTextoInteiro(estado: EstadoDaEntrada, texto: string): EstadoDaEntrada {
  return substituirTexto(estado, texto, texto.length)
}
