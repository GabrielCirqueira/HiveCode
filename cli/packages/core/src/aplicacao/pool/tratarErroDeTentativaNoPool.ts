import type { RegistroDeFalhaInterna } from '@/aplicacao/pool/analisarFalhasDoPedido'
import { classificarFalhaDeProvedor } from '@/aplicacao/pool/classificarFalhaDeProvedor'
import { registrarUsoDoPool } from '@/aplicacao/pool/registrarUsoDoPool'
import { RequisicaoCancelada } from '@/dominio/erros/RequisicaoCancelada'
import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'
import type { BarramentoDeEventos } from '@/portas/observabilidade/BarramentoDeEventos'
import type { RegistradorDeUso } from '@/portas/provedores/RegistradorDeUso'
import type { RepositorioDeEstadoDosProvedores } from '@/portas/provedores/RepositorioDeEstadoDosProvedores'
import type { Relogio } from '@/portas/sistema/Relogio'

export type ContextoDeFalhaNoPool = {
  readonly configuracao: ConfiguracaoDeProvedor
  readonly erro: unknown
  readonly esperaErroDeProvedorEmMs: number
  readonly repositorioDeEstado: RepositorioDeEstadoDosProvedores
  readonly relogio: Relogio
  readonly barramentoDeEventos?: BarramentoDeEventos
  readonly registradorDeUso?: RegistradorDeUso
  readonly sinalDeCancelamento?: AbortSignal
}

function montarRegistroDeFalha(
  configuracao: ConfiguracaoDeProvedor,
  decisao: Extract<
    ReturnType<typeof classificarFalhaDeProvedor>,
    { readonly tipo: 'fazer_fallback' }
  >,
  erro: unknown,
): RegistroDeFalhaInterna {
  return {
    falha: {
      provedorId: configuracao.id,
      motivo: decisao.motivoCurto,
      ...(decisao.statusHttp !== undefined ? { status: decisao.statusHttp } : {}),
    },
    motivoDeTroca: decisao.motivoDeTroca,
    modeloFalho: configuracao.modelo,
    ...(decisao.voltaEmSegundos !== undefined ? { voltaEmSegundos: decisao.voltaEmSegundos } : {}),
    ...(decisao.chaveDeErro400 !== undefined ? { chaveDeErro400: decisao.chaveDeErro400 } : {}),
    erroOriginal: erro,
  }
}

export async function tratarErroDeTentativaNoPool(
  contexto: ContextoDeFalhaNoPool,
): Promise<RegistroDeFalhaInterna> {
  const { configuracao, erro, relogio, registradorDeUso } = contexto
  if (erro instanceof RequisicaoCancelada || contexto.sinalDeCancelamento?.aborted) {
    throw erro instanceof RequisicaoCancelada
      ? erro
      : RequisicaoCancelada.peloUsuario(configuracao.id)
  }
  const decisao = classificarFalhaDeProvedor(
    configuracao,
    erro,
    relogio.agoraEmMilissegundos(),
    contexto.esperaErroDeProvedorEmMs,
  )
  if (decisao.tipo === 'propagar') {
    await registrarUsoDoPool(registradorDeUso, relogio, { configuracao, resultado: 'erro' })
    throw erro
  }
  if (decisao.novoEstado !== undefined) {
    await contexto.repositorioDeEstado.salvar(configuracao.id, decisao.novoEstado)
  }
  if (decisao.mensagemDeErroAoUsuario !== undefined) {
    contexto.barramentoDeEventos?.emitir({
      tipo: 'ErroOcorrido',
      mensagem: decisao.mensagemDeErroAoUsuario,
    })
  }
  await registrarUsoDoPool(registradorDeUso, relogio, {
    configuracao,
    resultado: decisao.resultadoDoUso,
    ...(decisao.statusHttp !== undefined ? { statusHttp: decisao.statusHttp } : {}),
    ...(decisao.resetEmUtc !== undefined ? { resetEmUtc: decisao.resetEmUtc } : {}),
  })
  return montarRegistroDeFalha(configuracao, decisao, erro)
}
