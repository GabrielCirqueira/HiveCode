import {
  criarEstadoDaAbaBackend,
  type EstadoDaAbaBackend,
} from '@executavel/abas/EstadoDaAbaBackend'
import type { AplicacaoMontada } from '@executavel/composicao/montarAplicacao'
import type { Sessao } from '@hivecode/core'

export type ResumoDeAbaBackend = {
  readonly id: string
  readonly titulo: string
}

export type GestorDeAbas = {
  readonly obter: (id: string) => EstadoDaAbaBackend
  readonly criar: () => ResumoDeAbaBackend
  readonly reiniciar: (id: string) => EstadoDaAbaBackend
  readonly listar: () => readonly ResumoDeAbaBackend[]
}

export function criarGestorDeAbas(
  aplicacao: AplicacaoMontada,
  sessaoInicial?: Sessao,
): GestorDeAbas {
  const abas = new Map<string, EstadoDaAbaBackend>()

  const criar = (): ResumoDeAbaBackend => {
    const sessao = aplicacao.sessaoAtiva.criarNova(`sessao-${Date.now()}-${abas.size}`, undefined, {
      diretorio: aplicacao.diretorioDoProjeto,
    })
    abas.set(sessao.id, criarEstadoDaAbaBackend(sessao))
    return { id: sessao.id, titulo: sessao.titulo }
  }

  if (sessaoInicial) {
    const estado = criarEstadoDaAbaBackend(sessaoInicial)
    estado.historico = sessaoInicial.mensagens
    abas.set(sessaoInicial.id, estado)
  } else {
    criar()
  }

  return {
    obter: (id) => {
      const estado = abas.get(id)
      if (!estado) {
        throw new Error(`Aba desconhecida: ${id}`)
      }
      return estado
    },
    criar,
    reiniciar: (id) => {
      const sessao = aplicacao.sessaoAtiva.criarNova(
        `sessao-${Date.now()}-${abas.size}`,
        undefined,
        { diretorio: aplicacao.diretorioDoProjeto },
      )
      const estado = criarEstadoDaAbaBackend(sessao)
      abas.set(id, estado)
      return estado
    },
    listar: () =>
      [...abas.entries()].map(([id, estado]) => ({
        id,
        titulo: estado.sessao.titulo,
      })),
  }
}

export function obterAbaInicial(gestor: GestorDeAbas): ResumoDeAbaBackend {
  const primeira = gestor.listar()[0]
  if (!primeira) {
    return gestor.criar()
  }
  return primeira
}
