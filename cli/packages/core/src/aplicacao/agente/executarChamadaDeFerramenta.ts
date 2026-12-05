import type { z } from 'zod'
import type { RegistroDeChamadasRepetidas } from '@/aplicacao/agente/RegistroDeChamadasRepetidas'
import type { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
import type { AvaliadorDePermissao } from '@/aplicacao/permissoes/AvaliadorDePermissao'
import type { ChamadaDeFerramenta } from '@/dominio/conversa/ChamadaDeFerramenta'
import type { Mensagem } from '@/dominio/conversa/Mensagem'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import type { ContextoDeExecucao } from '@/dominio/ferramentas/ContextoDeExecucao'
import type { ResultadoDaFerramenta } from '@/dominio/ferramentas/ResultadoDaFerramenta'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import type { ConsultaDePermissao } from '@/dominio/seguranca/Permissao'
import type { Ferramenta } from '@/portas/agente/Ferramenta'
import type { BarramentoDeEventos } from '@/portas/observabilidade/BarramentoDeEventos'

const LIMITE_MOTIVO_EVENTO = 160

export type OpcoesDeExecucaoDeChamada = {
  readonly chamada: ChamadaDeFerramenta
  readonly registro: RegistroDeFerramentas
  readonly contextoDeExecucao: ContextoDeExecucao
  readonly avaliadorDePermissao: AvaliadorDePermissao | undefined
  readonly barramentoDeEventos: BarramentoDeEventos | undefined
  readonly segredos: readonly string[]
  readonly registroDeRepeticoes?: RegistroDeChamadasRepetidas
}

export type ResultadoDeExecucaoDeChamada = {
  readonly mensagem: Mensagem
  readonly sucesso: boolean
  readonly motivoFalha?: string
  readonly atingiuLimiteDeRepeticao?: boolean
}

function resumirMotivo(motivo: string, segredos: readonly string[]): string {
  const limpo = ocultarSegredos(motivo, segredos).replace(/\s+/g, ' ').trim()
  return limpo.length > LIMITE_MOTIVO_EVENTO
    ? `${limpo.slice(0, LIMITE_MOTIVO_EVENTO - 1)}…`
    : limpo
}

function formatarErrosDeValidacao(problemas: readonly z.core.$ZodIssue[]): string {
  return problemas
    .map((item) => {
      const campo = item.path.length > 0 ? item.path.join('.') : 'argumentos'
      const esperado = 'expected' in item ? ` (esperado: ${String(item.expected)})` : ''
      return `${campo}: ${item.message}${esperado}`
    })
    .join('; ')
}

function montarConsultaDePermissao(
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

function montarRetorno(
  chamadaId: string,
  resultado: ResultadoDaFerramenta,
  segredos: readonly string[],
  atingiuLimiteDeRepeticao = false,
): ResultadoDeExecucaoDeChamada {
  const textoBruto = resultado.tipo === 'sucesso' ? resultado.saida : `Erro: ${resultado.motivo}`
  const sucesso = resultado.tipo === 'sucesso'
  return {
    mensagem: {
      papel: 'ferramenta',
      chamadaId,
      conteudo: ocultarSegredos(textoBruto, segredos),
    },
    sucesso,
    ...(!sucesso ? { motivoFalha: resumirMotivo(resultado.motivo, segredos) } : {}),
    ...(atingiuLimiteDeRepeticao ? { atingiuLimiteDeRepeticao: true } : {}),
  }
}

async function rodarFerramentaComSeguranca(
  ferramenta: Ferramenta<unknown>,
  argumentosValidados: unknown,
  opcoes: OpcoesDeExecucaoDeChamada,
): Promise<ResultadoDaFerramenta> {
  const { contextoDeExecucao, barramentoDeEventos, segredos } = opcoes
  barramentoDeEventos?.emitir({ tipo: 'FerramentaIniciada', nome: ferramenta.nome })
  try {
    const resultado = await ferramenta.executar(argumentosValidados, contextoDeExecucao)
    barramentoDeEventos?.emitir({
      tipo: 'FerramentaConcluida',
      nome: ferramenta.nome,
      sucesso: resultado.tipo === 'sucesso',
      ...(resultado.tipo === 'falha_esperada'
        ? { motivo: resumirMotivo(resultado.motivo, segredos) }
        : {}),
    })
    return resultado
  } catch (erro) {
    const motivo = erro instanceof Error ? erro.message : 'erro inesperado'
    barramentoDeEventos?.emitir({
      tipo: 'FerramentaConcluida',
      nome: ferramenta.nome,
      sucesso: false,
      motivo: resumirMotivo(motivo, segredos),
    })
    if (erro instanceof ArquivoForaDoProjeto) {
      return { tipo: 'falha_esperada', motivo: erro.message }
    }
    throw erro
  }
}

function verificarRepeticaoAnterior(
  opcoes: OpcoesDeExecucaoDeChamada,
): ResultadoDeExecucaoDeChamada | undefined {
  const { chamada, segredos, registroDeRepeticoes } = opcoes
  if (!registroDeRepeticoes) {
    return undefined
  }
  const consulta = registroDeRepeticoes.consultar(chamada.nome, chamada.argumentos)
  if (consulta.tipo === 'permitir') {
    return undefined
  }
  if (consulta.tipo === 'repeticao_de_falha') {
    const motivo = `Você já tentou isso e falhou com: ${consulta.motivoAnterior}. Mude os argumentos ou use outra ferramenta.`
    opcoes.barramentoDeEventos?.emitir({
      tipo: 'FerramentaConcluida',
      nome: chamada.nome,
      sucesso: false,
      motivo: resumirMotivo(motivo, segredos),
    })
    return montarRetorno(
      chamada.id,
      { tipo: 'falha_esperada', motivo },
      segredos,
      consulta.atingiuLimite,
    )
  }
  return montarRetorno(
    chamada.id,
    { tipo: 'sucesso', saida: `${consulta.saidaAnterior}\n(mesmo resultado de antes, nada mudou)` },
    segredos,
    consulta.atingiuLimite,
  )
}

export async function executarChamadaDeFerramenta(
  opcoes: OpcoesDeExecucaoDeChamada,
): Promise<ResultadoDeExecucaoDeChamada> {
  const { chamada, registro, segredos } = opcoes
  const ferramenta = registro.obter(chamada.nome)
  if (!ferramenta) {
    const disponiveis = registro.listarNomes().join(', ')
    return montarRetorno(
      chamada.id,
      {
        tipo: 'falha_esperada',
        motivo: `Ferramenta "${chamada.nome}" não existe. Disponíveis: ${disponiveis || 'nenhuma'}.`,
      },
      segredos,
    )
  }
  const validado = ferramenta.esquema.safeParse(chamada.argumentos)
  if (!validado.success) {
    return montarRetorno(
      chamada.id,
      {
        tipo: 'falha_esperada',
        motivo: `Argumentos inválidos para "${chamada.nome}": ${formatarErrosDeValidacao(validado.error.issues)}. Corrija e tente novamente.`,
      },
      segredos,
    )
  }
  const repetida = verificarRepeticaoAnterior(opcoes)
  if (repetida) {
    return repetida
  }
  if (opcoes.avaliadorDePermissao) {
    const consulta = montarConsultaDePermissao(chamada.nome, chamada.argumentos, segredos)
    const permissao = await opcoes.avaliadorDePermissao.verificar(consulta)
    if (!permissao.permitido) {
      return montarRetorno(
        chamada.id,
        { tipo: 'falha_esperada', motivo: permissao.motivo },
        segredos,
      )
    }
  }
  const resultado = await rodarFerramentaComSeguranca(ferramenta, validado.data, opcoes)
  opcoes.registroDeRepeticoes?.registrar(chamada.nome, chamada.argumentos, resultado)
  return montarRetorno(chamada.id, resultado, segredos)
}
