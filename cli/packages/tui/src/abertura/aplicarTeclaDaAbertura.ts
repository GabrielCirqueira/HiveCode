import type { TeclaDoTerminal } from '@tui/entrada/interpretarTeclaDaEntrada'
import { ehTextoImprimivel } from '@tui/entrada/interpretarTeclaDaEntrada'

export type ModoDaAbertura = 'aguardando' | 'linha' | 'simnao'

export type EstadoDaAbertura = {
  readonly titulo: string
  readonly linhas: readonly string[]
  readonly modo: ModoDaAbertura
  readonly prompt: string
  readonly campo: string
}

export type EfeitoDaTeclaDaAbertura =
  | { readonly tipo: 'estado'; readonly estado: EstadoDaAbertura }
  | { readonly tipo: 'responder'; readonly valor: string; readonly estado: EstadoDaAbertura }
  | { readonly tipo: 'cancelar' }

function ehEnter(tecla: TeclaDoTerminal): boolean {
  return tecla.name === 'return' || tecla.name === 'enter'
}

function ehCancelar(tecla: TeclaDoTerminal): boolean {
  return tecla.name === 'escape' || (tecla.ctrl && tecla.name === 'c')
}

function responder(estado: EstadoDaAbertura, valor: string): EfeitoDaTeclaDaAbertura {
  return {
    tipo: 'responder',
    valor,
    estado: { ...estado, modo: 'aguardando', prompt: '', campo: '' },
  }
}

function teclaSimNao(estado: EstadoDaAbertura, tecla: TeclaDoTerminal): EfeitoDaTeclaDaAbertura {
  if (ehCancelar(tecla) || tecla.sequence.toLowerCase() === 'n') {
    return responder(estado, 'n')
  }
  const letra = tecla.sequence.toLowerCase()
  if (ehEnter(tecla) || letra === 's' || letra === 'y') {
    return responder(estado, 's')
  }
  return { tipo: 'estado', estado }
}

function teclaLinha(estado: EstadoDaAbertura, tecla: TeclaDoTerminal): EfeitoDaTeclaDaAbertura {
  if (ehCancelar(tecla)) {
    return estado.campo.length === 0 ? { tipo: 'cancelar' } : responder(estado, '')
  }
  if (ehEnter(tecla)) {
    return responder(estado, estado.campo)
  }
  if (tecla.name === 'backspace' || tecla.name === 'delete') {
    return { tipo: 'estado', estado: { ...estado, campo: estado.campo.slice(0, -1) } }
  }
  if (!ehTextoImprimivel(tecla)) {
    return { tipo: 'estado', estado }
  }
  return { tipo: 'estado', estado: { ...estado, campo: estado.campo + tecla.sequence } }
}

export function aplicarTeclaDaAbertura(
  estado: EstadoDaAbertura,
  tecla: TeclaDoTerminal,
): EfeitoDaTeclaDaAbertura {
  if (estado.modo === 'simnao') {
    return teclaSimNao(estado, tecla)
  }
  if (estado.modo === 'linha') {
    return teclaLinha(estado, tecla)
  }
  if (ehCancelar(tecla)) {
    return { tipo: 'cancelar' }
  }
  return { tipo: 'estado', estado }
}
