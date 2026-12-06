import type { RegistroDeChamadasRepetidas } from '@/aplicacao/agente/RegistroDeChamadasRepetidas'
import type { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
import {
  formatarErrosDeValidacao,
  montarConsultaDePermissao,
  resumirMotivoDeFerramenta,
  resumirSaidaDeComando,
} from '@/aplicacao/agente/suporteDeChamadaDeFerramenta'
import type { AvaliadorDePermissao } from '@/aplicacao/permissoes/AvaliadorDePermissao'
import type { ChamadaDeFerramenta } from '@/dominio/conversa/ChamadaDeFerramenta'
import type { Mensagem } from '@/dominio/conversa/Mensagem'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import type { ContextoDeExecucao } from '@/dominio/ferramentas/ContextoDeExecucao'
import type { ResultadoDaFerramenta } from '@/dominio/ferramentas/ResultadoDaFerramenta'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import type { Ferramenta } from '@/portas/agente/Ferramenta'
import type { BarramentoDeEventos } from '@/portas/observabilidade/BarramentoDeEventos'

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
    ...(!sucesso ? { motivoFalha: resumirMotivoDeFerramenta(resultado.motivo, segredos) } : {}),
    ...(atingiuLimiteDeRepeticao ? { atingiuLimiteDeRepeticao: true } : {}),
  }
}

function extrairAlvoSeguro(
  argumentos: Readonly<Record<string, unknown>>,
  segredos: readonly string[],
): string | undefined {
  const bruto =
    typeof argumentos.caminho === 'string'
      ? argumentos.caminho
      : typeof argumentos.comando === 'string'
        ? argumentos.comando
        : typeof argumentos.padrao === 'string'
          ? argumentos.padrao
          : undefined
  return bruto !== undefined ? ocultarSegredos(bruto, segredos).slice(0, 80) : undefined
}

function emitirConclusaoDeFerramenta(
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

async function rodarFerramentaComSeguranca(
  ferramenta: Ferramenta<unknown>,
  argumentosValidados: unknown,
  opcoes: OpcoesDeExecucaoDeChamada,
): Promise<ResultadoDaFerramenta> {
  const { contextoDeExecucao, barramentoDeEventos, segredos, chamada } = opcoes
  const alvo = extrairAlvoSeguro(chamada.argumentos, segredos)
  barramentoDeEventos?.emitir({
    tipo: 'FerramentaIniciada',
    nome: ferramenta.nome,
    ...(alvo !== undefined ? { alvo } : {}),
  })
  try {
    const resultado = await ferramenta.executar(argumentosValidados, contextoDeExecucao)
    emitirConclusaoDeFerramenta(barramentoDeEventos, ferramenta.nome, alvo, {
      resultado,
      segredos,
    })
    return resultado
  } catch (erro) {
    const motivo = erro instanceof Error ? erro.message : 'erro inesperado'
    barramentoDeEventos?.emitir({
      tipo: 'FerramentaConcluida',
      nome: ferramenta.nome,
      sucesso: false,
      ...(alvo !== undefined ? { alvo } : {}),
      motivo: resumirMotivoDeFerramenta(motivo, segredos),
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
      motivo: resumirMotivoDeFerramenta(motivo, segredos),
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
