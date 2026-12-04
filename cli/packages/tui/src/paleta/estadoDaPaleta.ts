export type EstadoDaPaleta = {
  readonly consulta: string
  readonly indice: number
}

export type AcaoDaPaleta =
  | { readonly tipo: 'Reiniciar' }
  | { readonly tipo: 'Digitar'; readonly texto: string }
  | { readonly tipo: 'ApagarUltimo' }
  | { readonly tipo: 'Mover'; readonly passo: 1 | -1; readonly total: number }

export function criarEstadoDaPaleta(): EstadoDaPaleta {
  return { consulta: '', indice: 0 }
}

export function reduzirPaleta(estado: EstadoDaPaleta, acao: AcaoDaPaleta): EstadoDaPaleta {
  switch (acao.tipo) {
    case 'Reiniciar':
      return criarEstadoDaPaleta()
    case 'Digitar':
      return { consulta: `${estado.consulta}${acao.texto}`, indice: 0 }
    case 'ApagarUltimo':
      return { consulta: estado.consulta.slice(0, -1), indice: 0 }
    case 'Mover': {
      if (acao.total === 0) {
        return estado
      }
      return { ...estado, indice: (estado.indice + acao.passo + acao.total) % acao.total }
    }
  }
}
