import type { ResumoDeSessao } from '@hivecode/core'

export type EstadoDoSeletorDeSessoes = {
  readonly consulta: string
  readonly indice: number
  readonly somenteDiretorioAtual: boolean
}

export type AcaoDoSeletorDeSessoes =
  | { readonly tipo: 'Resetar' }
  | { readonly tipo: 'Digitar'; readonly texto: string }
  | { readonly tipo: 'ApagarUltimo' }
  | { readonly tipo: 'AlternarEscopoDiretorio' }
  | { readonly tipo: 'Mover'; readonly passo: number; readonly total: number }

export function criarEstadoDoSeletorDeSessoes(): EstadoDoSeletorDeSessoes {
  return { consulta: '', indice: 0, somenteDiretorioAtual: true }
}

export function reduzirSeletorDeSessoes(
  estado: EstadoDoSeletorDeSessoes,
  acao: AcaoDoSeletorDeSessoes,
): EstadoDoSeletorDeSessoes {
  switch (acao.tipo) {
    case 'Resetar':
      return criarEstadoDoSeletorDeSessoes()
    case 'Digitar':
      return { ...estado, consulta: `${estado.consulta}${acao.texto}`, indice: 0 }
    case 'ApagarUltimo':
      return { ...estado, consulta: estado.consulta.slice(0, -1), indice: 0 }
    case 'AlternarEscopoDiretorio':
      return { ...estado, somenteDiretorioAtual: !estado.somenteDiretorioAtual, indice: 0 }
    case 'Mover': {
      if (acao.total <= 0) {
        return { ...estado, indice: 0 }
      }
      const proximo = (estado.indice + acao.passo + acao.total) % acao.total
      return { ...estado, indice: proximo }
    }
  }
}

export function filtrarSessoes(
  sessoes: readonly ResumoDeSessao[],
  opcoes: {
    readonly consulta: string
    readonly somenteDiretorioAtual: boolean
    readonly diretorioAtual?: string
  },
): readonly ResumoDeSessao[] {
  const termo = opcoes.consulta.trim().toLowerCase()
  return sessoes.filter((item) => {
    if (
      opcoes.somenteDiretorioAtual &&
      opcoes.diretorioAtual &&
      item.diretorio &&
      item.diretorio !== opcoes.diretorioAtual
    ) {
      return false
    }
    if (termo.length === 0) {
      return true
    }
    const alvo =
      `${item.id} ${item.titulo} ${item.previa ?? ''} ${item.diretorio ?? ''}`.toLowerCase()
    return alvo.includes(termo)
  })
}
