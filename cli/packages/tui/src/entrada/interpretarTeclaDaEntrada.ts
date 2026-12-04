import { type EstadoDaEntrada, localizarCursor } from '@tui/entrada/EstadoDaEntrada'
import type { AcaoDaEntrada } from '@tui/entrada/reduzirEntrada'

export type TeclaDoTerminal = {
  readonly name: string
  readonly sequence: string
  readonly ctrl: boolean
  readonly meta: boolean
  readonly shift: boolean
  readonly option: boolean
}

export type ComandoDaEntrada =
  | { readonly tipo: 'acao'; readonly acao: AcaoDaEntrada }
  | { readonly tipo: 'enviar' }
  | { readonly tipo: 'nenhum' }

const NENHUM: ComandoDaEntrada = { tipo: 'nenhum' }
const NOVA_LINHA: ComandoDaEntrada = { tipo: 'acao', acao: { tipo: 'Inserir', texto: '\n' } }

function acao(a: AcaoDaEntrada): ComandoDaEntrada {
  return { tipo: 'acao', acao: a }
}

export function ehTextoImprimivel(tecla: TeclaDoTerminal): boolean {
  if (tecla.ctrl || tecla.meta || tecla.option || tecla.sequence.length === 0) {
    return false
  }
  const pontos = Array.from(tecla.sequence)
  const codigo = pontos[0]?.codePointAt(0) ?? 0
  return pontos.length === 1 && codigo >= 32 && codigo !== 127
}

function ehEnter(tecla: TeclaDoTerminal): boolean {
  return tecla.name === 'return' || tecla.name === 'enter'
}

function ehNovaLinha(tecla: TeclaDoTerminal, estado: EstadoDaEntrada): boolean {
  if (tecla.name === 'linefeed' || (tecla.ctrl && tecla.name === 'j')) {
    return true
  }
  if (!ehEnter(tecla)) {
    return false
  }
  const terminaComBarra = estado.texto.slice(0, estado.cursor).endsWith('\\')
  return tecla.shift || tecla.meta || tecla.option || terminaComBarra
}

function interpretarEnter(tecla: TeclaDoTerminal, estado: EstadoDaEntrada): ComandoDaEntrada {
  if (ehNovaLinha(tecla, estado)) {
    const usouBarra = estado.texto.slice(0, estado.cursor).endsWith('\\') && ehEnter(tecla)
    const comModificador = tecla.shift || tecla.meta || tecla.option
    return usouBarra && !comModificador ? acao({ tipo: 'SubstituirBarraPorNovaLinha' }) : NOVA_LINHA
  }
  const selecionada = estado.sugestoes[estado.indiceDaSugestao]
  if (
    selecionada &&
    !(selecionada.tipo === 'comando' && estado.texto.trim() === selecionada.rotulo)
  ) {
    return acao({ tipo: 'AceitarSugestao' })
  }
  return { tipo: 'enviar' }
}

function interpretarSetaVertical(nome: 'up' | 'down', estado: EstadoDaEntrada): ComandoDaEntrada {
  if (estado.sugestoes.length > 0) {
    return acao({ tipo: 'NavegarSugestoes', passo: nome === 'up' ? -1 : 1 })
  }
  const { linha } = localizarCursor(estado.texto, estado.cursor)
  const ultimaLinha = estado.texto.split('\n').length - 1
  if (nome === 'up') {
    return linha === 0
      ? acao({ tipo: 'NavegarHistorico', sentido: 'anterior' })
      : acao({ tipo: 'MoverCursor', direcao: 'cima' })
  }
  return linha === ultimaLinha
    ? acao({ tipo: 'NavegarHistorico', sentido: 'proximo' })
    : acao({ tipo: 'MoverCursor', direcao: 'baixo' })
}

function interpretarEscape(estado: EstadoDaEntrada): ComandoDaEntrada {
  if (estado.sugestoes.length > 0) {
    return acao({ tipo: 'FecharSugestoes' })
  }
  return estado.texto.length > 0 ? acao({ tipo: 'Limpar' }) : NENHUM
}

function interpretarNavegacao(nome: string): ComandoDaEntrada {
  switch (nome) {
    case 'left':
      return acao({ tipo: 'MoverCursor', direcao: 'esquerda' })
    case 'right':
      return acao({ tipo: 'MoverCursor', direcao: 'direita' })
    case 'home':
      return acao({ tipo: 'MoverCursor', direcao: 'inicio' })
    case 'end':
      return acao({ tipo: 'MoverCursor', direcao: 'fim' })
    case 'backspace':
      return acao({ tipo: 'ApagarAntes' })
    case 'delete':
      return acao({ tipo: 'ApagarDepois' })
    default:
      return NENHUM
  }
}

function interpretarControle(tecla: TeclaDoTerminal): ComandoDaEntrada {
  if (tecla.name === 'a') {
    return acao({ tipo: 'MoverCursor', direcao: 'inicio' })
  }
  if (tecla.name === 'e') {
    return acao({ tipo: 'MoverCursor', direcao: 'fim' })
  }
  return tecla.name === 'u' ? acao({ tipo: 'Limpar' }) : NENHUM
}

export function interpretarTeclaDaEntrada(
  tecla: TeclaDoTerminal,
  estado: EstadoDaEntrada,
): ComandoDaEntrada {
  if (ehNovaLinha(tecla, estado) || ehEnter(tecla)) {
    return interpretarEnter(tecla, estado)
  }
  if (tecla.name === 'up' || tecla.name === 'down') {
    return interpretarSetaVertical(tecla.name, estado)
  }
  if (tecla.name === 'tab' && estado.sugestoes.length > 0) {
    return acao({ tipo: 'AceitarSugestao' })
  }
  if (tecla.name === 'escape') {
    return interpretarEscape(estado)
  }
  if (tecla.ctrl) {
    return interpretarControle(tecla)
  }
  if (ehTextoImprimivel(tecla)) {
    return acao({ tipo: 'Inserir', texto: tecla.sequence })
  }
  return interpretarNavegacao(tecla.name)
}
