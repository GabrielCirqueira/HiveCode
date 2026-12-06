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

function resumirLinhaDeTrecho(texto: string, segredos: readonly string[]): string {
  const seguro = ocultarSegredos(texto, segredos)
  const primeira =
    seguro
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l.length > 0) ?? ''
  return primeira.length > 68 ? `${primeira.slice(0, 67)}…` : primeira
}

function resumirEdicaoParaPermissao(
  nome: string,
  argumentos: Readonly<Record<string, unknown>>,
  segredos: readonly string[],
): string | undefined {
  if (
    nome === 'editarArquivo' &&
    typeof argumentos.textoAntigo === 'string' &&
    typeof argumentos.textoNovo === 'string'
  ) {
    const linhasAntigas = argumentos.textoAntigo.split(/\r?\n/).length
    const linhasNovas = argumentos.textoNovo.split(/\r?\n/).length
    const antiga = resumirLinhaDeTrecho(argumentos.textoAntigo, segredos)
    const nova = resumirLinhaDeTrecho(argumentos.textoNovo, segredos)
    const partes = [`Alteração (-${linhasAntigas}/+${linhasNovas} linhas)`]
    if (antiga.length > 0) partes.push(`- ${antiga}`)
    if (nova.length > 0) partes.push(`+ ${nova}`)
    return partes.join('\n')
  }
  if (nome === 'escreverArquivo' && typeof argumentos.conteudo === 'string') {
    const totalLinhas = argumentos.conteudo.split(/\r?\n/).length
    return `Gravar arquivo (${totalLinhas} ${totalLinhas === 1 ? 'linha' : 'linhas'})`
  }
  return undefined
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
    const previa = resumirEdicaoParaPermissao(nome, argumentos, segredos)
    return {
      ferramenta: nome,
      tipoDeAlvo: 'caminho',
      alvo: argumentos.caminho,
      detalhe: previa ?? argumentos.caminho,
    }
  }
  return { ferramenta: nome, tipoDeAlvo: 'caminho', alvo: '.', detalhe: nome }
}
