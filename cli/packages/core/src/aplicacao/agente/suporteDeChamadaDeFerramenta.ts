import type { z } from 'zod'
import type { ResultadoDaFerramenta } from '@/dominio/ferramentas/ResultadoDaFerramenta'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import type { ConsultaDePermissao } from '@/dominio/seguranca/Permissao'
import type { BarramentoDeEventos } from '@/portas/observabilidade/BarramentoDeEventos'

const LIMITE_MOTIVO_EVENTO = 240
const LIMITE_SAIDA_COMANDO_EVENTO = 320

export function emitirConclusaoDeFerramenta(
  barramento: BarramentoDeEventos | undefined,
  nome: string,
  alvo: string | undefined,
  detalhes: {
    readonly resultado: ResultadoDaFerramenta
    readonly segredos: readonly string[]
  },
): void {
  const { resultado, segredos } = detalhes
  const saidaResumida = resumirSaidaDeComando(nome, resultado, segredos)
  barramento?.emitir({
    tipo: 'FerramentaConcluida',
    nome,
    sucesso: resultado.tipo === 'sucesso',
    ...(alvo !== undefined ? { alvo } : {}),
    ...(saidaResumida !== undefined ? { saidaResumida } : {}),
    ...(resultado.tipo === 'falha_esperada'
      ? { motivo: resumirMotivoDeFerramenta(resultado.motivo, segredos) }
      : {}),
  })
}

function resumirSaidaDeComando(
  nome: string,
  resultado: ResultadoDaFerramenta,
  segredos: readonly string[],
): string | undefined {
  if (nome !== 'executarComando' || resultado.tipo !== 'sucesso') {
    return undefined
  }
  const linhas = ocultarSegredos(resultado.saida, segredos)
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0)
  if (linhas.length === 0) {
    return undefined
  }
  const cabecalho = linhas[0] ?? ''
  const ultimas = linhas.length > 1 ? linhas.slice(-4) : []
  const combinadas = ultimas[0] === cabecalho ? ultimas : [cabecalho, ...ultimas]
  return combinadas.join('\n').slice(0, LIMITE_SAIDA_COMANDO_EVENTO)
}

export function resumirMotivoDeFerramenta(motivo: string, segredos: readonly string[]): string {
  const limpo = ocultarSegredos(motivo, segredos).replace(/\s+/g, ' ').trim()
  if (limpo.length <= LIMITE_MOTIVO_EVENTO) {
    return limpo
  }
  const corte = limpo.slice(0, LIMITE_MOTIVO_EVENTO - 1)
  const espaco = corte.lastIndexOf(' ')
  return espaco >= Math.floor(LIMITE_MOTIVO_EVENTO * 0.5)
    ? `${corte.slice(0, espaco).trimEnd()}…`
    : `${corte.trimEnd()}…`
}

export function formatarErrosDeValidacao(problemas: readonly z.core.$ZodIssue[]): string {
  return problemas
    .map((item) => {
      const campo = item.path.length > 0 ? item.path.join('.') : 'argumentos'
      const esperado = 'expected' in item ? ` (esperado: ${String(item.expected)})` : ''
      return `${campo}: ${item.message}${esperado}`
    })
    .join('; ')
}

export function montarConsultaDePermissao(
  nome: string,
  argumentos: Readonly<Record<string, unknown>>,
  segredos: readonly string[],
): ConsultaDePermissao {
  if (typeof argumentos.comando === 'string') {
    const comandoSeguro = ocultarSegredos(argumentos.comando, segredos)
    return {
      ferramenta: nome,
      tipoDeAlvo: 'comando',
      alvo: argumentos.comando,
      detalhe: comandoSeguro,
    }
  }
  if (typeof argumentos.caminho === 'string') {
    return {
      ferramenta: nome,
      tipoDeAlvo: 'caminho',
      alvo: argumentos.caminho,
      detalhe: argumentos.caminho,
    }
  }
  return { ferramenta: nome, tipoDeAlvo: 'caminho', alvo: '.', detalhe: nome }
}
