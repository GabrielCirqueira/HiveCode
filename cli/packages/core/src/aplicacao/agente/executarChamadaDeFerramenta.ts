import type { z } from 'zod'
import type { ChamadaDeFerramenta } from '../../dominio/conversa/ChamadaDeFerramenta'
import type { Mensagem } from '../../dominio/conversa/Mensagem'
import { ArquivoForaDoProjeto } from '../../dominio/erros/ArquivoForaDoProjeto'
import type { ContextoDeExecucao } from '../../dominio/ferramentas/ContextoDeExecucao'
import type { ResultadoDaFerramenta } from '../../dominio/ferramentas/ResultadoDaFerramenta'
import { ocultarSegredos } from '../../dominio/seguranca/ocultarSegredos'
import type { ConsultaDePermissao } from '../../dominio/seguranca/Permissao'
import type { Ferramenta } from '../../portas/agente/Ferramenta'
import type { BarramentoDeEventos } from '../../portas/observabilidade/BarramentoDeEventos'
import type { AvaliadorDePermissao } from '../permissoes/AvaliadorDePermissao'
import type { RegistroDeFerramentas } from './RegistroDeFerramentas'

export type OpcoesDeExecucaoDeChamada = {
  readonly chamada: ChamadaDeFerramenta
  readonly registro: RegistroDeFerramentas
  readonly contextoDeExecucao: ContextoDeExecucao
  readonly avaliadorDePermissao: AvaliadorDePermissao | undefined
  readonly barramentoDeEventos: BarramentoDeEventos | undefined
  readonly segredos: readonly string[]
}

function formatarErrosDeValidacao(problemas: readonly z.core.$ZodIssue[]): string {
  return problemas
    .map((item) => {
      const campo = item.path.length > 0 ? item.path.join('.') : 'argumentos'
      return `${campo}: ${item.message}`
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
  return {
    ferramenta: nome,
    tipoDeAlvo: 'caminho',
    alvo: '.',
    detalhe: nome,
  }
}

function formatarMensagemDeFerramenta(
  chamadaId: string,
  resultado: ResultadoDaFerramenta,
  segredos: readonly string[],
): Mensagem {
  const textoBruto = resultado.tipo === 'sucesso' ? resultado.saida : `Erro: ${resultado.motivo}`
  return {
    papel: 'ferramenta',
    chamadaId,
    conteudo: ocultarSegredos(textoBruto, segredos),
  }
}

async function rodarFerramentaComSeguranca(
  ferramenta: Ferramenta<unknown>,
  argumentosValidados: unknown,
  contextoDeExecucao: ContextoDeExecucao,
  barramentoDeEventos: BarramentoDeEventos | undefined,
): Promise<ResultadoDaFerramenta> {
  barramentoDeEventos?.emitir({ tipo: 'FerramentaIniciada', nome: ferramenta.nome })
  try {
    const resultado = await ferramenta.executar(argumentosValidados, contextoDeExecucao)
    barramentoDeEventos?.emitir({
      tipo: 'FerramentaConcluida',
      nome: ferramenta.nome,
      sucesso: resultado.tipo === 'sucesso',
    })
    return resultado
  } catch (erro) {
    barramentoDeEventos?.emitir({
      tipo: 'FerramentaConcluida',
      nome: ferramenta.nome,
      sucesso: false,
    })
    if (erro instanceof ArquivoForaDoProjeto) {
      return { tipo: 'falha_esperada', motivo: erro.message }
    }
    throw erro
  }
}

export async function executarChamadaDeFerramenta(
  opcoes: OpcoesDeExecucaoDeChamada,
): Promise<Mensagem> {
  const { chamada, registro, segredos } = opcoes
  const ferramenta = registro.obter(chamada.nome)
  if (!ferramenta) {
    const disponiveis = registro.listarNomes().join(', ')
    return formatarMensagemDeFerramenta(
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
    return formatarMensagemDeFerramenta(
      chamada.id,
      {
        tipo: 'falha_esperada',
        motivo: `Argumentos inválidos para "${chamada.nome}": ${formatarErrosDeValidacao(validado.error.issues)}. Corrija e tente novamente.`,
      },
      segredos,
    )
  }
  if (opcoes.avaliadorDePermissao) {
    const consulta = montarConsultaDePermissao(chamada.nome, chamada.argumentos, segredos)
    const permissao = await opcoes.avaliadorDePermissao.verificar(consulta)
    if (!permissao.permitido) {
      return formatarMensagemDeFerramenta(
        chamada.id,
        { tipo: 'falha_esperada', motivo: permissao.motivo },
        segredos,
      )
    }
  }
  const resultado = await rodarFerramentaComSeguranca(
    ferramenta,
    validado.data,
    opcoes.contextoDeExecucao,
    opcoes.barramentoDeEventos,
  )
  return formatarMensagemDeFerramenta(chamada.id, resultado, segredos)
}
