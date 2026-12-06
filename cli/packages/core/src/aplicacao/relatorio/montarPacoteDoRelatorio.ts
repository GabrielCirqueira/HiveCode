import { gzipSync } from 'node:zlib'
import { cortarNasPontas, type PacoteDoRelatorio } from '@/dominio/relatorio/PacoteDoRelatorio'
import { redigirTexto } from '@/dominio/seguranca/redigirRegistro'
import type { AmbienteDaSessao, RegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'

const LIMITE_DE_ARQUIVO = 64 * 1024
const LIMITE_COMPRIMIDO = 25 * 1024 * 1024

const CAMPOS = ['conteudo', 'saida', 'diff', 'resultado', 'texto', 'mensagem'] as const

export type ContextoDoPacote = {
  readonly perfil?: string
  readonly provedores?: readonly Record<string, unknown>[]
  readonly hivecode?: unknown
  readonly estadoDoPool?: PacoteDoRelatorio['estadoDoPool']
}

export function prepararConteudoDoRelatorio(registros: readonly RegistroDeSessao[]): {
  readonly registros: RegistroDeSessao[]
  readonly aviso?: string
} {
  const cortados = registros.map(cortarCampos)
  return limitarComprimido(cortados)
}

export function montarPacoteDoRelatorio(
  registros: readonly RegistroDeSessao[],
  contexto: ContextoDoPacote = {},
): PacoteDoRelatorio {
  return {
    ambiente: ambienteDe(registros),
    configuracao: {
      perfil: contexto.perfil ?? 'producao',
      provedores: (contexto.provedores ?? []).map(semChaves) as Record<string, unknown>[],
      hivecode: semChaves(contexto.hivecode ?? {}),
    },
    estadoDoPool: contexto.estadoDoPool ?? estadoDoJournal(registros),
    indiceDeErros: registros
      .filter((item) => item.tipo === 'erro_ocorrido')
      .map((item) => item.sequencia),
  }
}

function cortarCampos(registro: RegistroDeSessao): RegistroDeSessao {
  const dados: Record<string, unknown> = { ...registro.dados }
  for (const campo of CAMPOS) {
    if (typeof dados[campo] === 'string') {
      dados[campo] = cortarNasPontas(dados[campo], LIMITE_DE_ARQUIVO)
    }
  }
  return { ...registro, dados } as RegistroDeSessao
}

function limitarComprimido(registros: RegistroDeSessao[]): {
  registros: RegistroDeSessao[]
  aviso?: string
} {
  let atual = registros
  let aviso: string | undefined
  for (
    let volta = 0;
    volta < 8 && gzipSync(JSON.stringify(atual)).length > LIMITE_COMPRIMIDO;
    volta += 1
  ) {
    atual = atual.map((registro) => cortarMaiorCampo(registro))
    aviso = 'O relatório passou de 25 MB e o meio dos registros maiores foi cortado.'
  }
  return aviso ? { registros: atual, aviso } : { registros: atual }
}

function cortarMaiorCampo(registro: RegistroDeSessao): RegistroDeSessao {
  const dados: Record<string, unknown> = { ...registro.dados }
  let maior = ''
  for (const campo of CAMPOS) {
    if (typeof dados[campo] === 'string' && dados[campo].length > maior.length) {
      maior = campo
    }
  }
  const valor = dados[maior]
  if (typeof valor === 'string' && valor.length > 1024) {
    dados[maior] = cortarNasPontas(valor, Math.floor(valor.length / 2))
  }
  return { ...registro, dados } as RegistroDeSessao
}

function ambienteDe(registros: readonly RegistroDeSessao[]): AmbienteDaSessao {
  const inicio = registros.find((item) => item.tipo === 'sessao_iniciada')
  const ambiente = inicio?.dados.ambiente
  if (ambiente && typeof ambiente === 'object') {
    return ambiente as AmbienteDaSessao
  }
  return {
    versaoDoCli: 'desconhecida',
    sistema: 'desconhecido',
    bun: 'desconhecido',
    shell: 'desconhecido',
    projeto: { nome: 'desconhecido' },
  }
}

function estadoDoJournal(
  registros: readonly RegistroDeSessao[],
): PacoteDoRelatorio['estadoDoPool'] {
  const trocas = registros.filter((item) => item.tipo === 'provedor_trocado')
  return trocas.map((item) => {
    const dados = item.dados as { para?: string; voltaEmSegundos?: number }
    return {
      provedorId: dados.para ?? 'desconhecido',
      ...(dados.voltaEmSegundos !== undefined ? { voltaEm: `${dados.voltaEmSegundos}s` } : {}),
      fixo: false,
    }
  })
}

function semChaves(valor: unknown): unknown {
  if (Array.isArray(valor)) {
    return valor.map(semChaves)
  }
  if (valor !== null && typeof valor === 'object') {
    const saida: Record<string, unknown> = {}
    for (const [chave, item] of Object.entries(valor)) {
      if (/key|token|secret|password|chave/i.test(chave)) {
        continue
      }
      saida[chave] = semChaves(item)
    }
    return saida
  }
  return typeof valor === 'string' ? redigirTexto(valor) : valor
}
