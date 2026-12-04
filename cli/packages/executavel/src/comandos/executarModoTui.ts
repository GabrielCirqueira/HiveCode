import { carregarAtalhosPersonalizados } from '@executavel/composicao/carregarAtalhosPersonalizados'
import type { PonteDeAprovacao } from '@executavel/composicao/criarPonteDeAprovacao'
import type { AplicacaoMontada } from '@executavel/composicao/montarAplicacao'
import { criarSugestorDeArquivosDoProjeto } from '@executavel/composicao/sugerirArquivosDoProjeto'
import type { AcaoDeComandoDeBarra, Mensagem, Sessao } from '@hivecode/core'
import { iniciarTui, type OpcoesParaIniciarTui, type ResultadoDeEnvioDaTui } from '@hivecode/tui'

type EstadoDaSessaoTui = {
  sessao: Sessao
  historico: readonly Mensagem[]
}

function obterProvedorInicial(aplicacao: AplicacaoMontada): {
  readonly id: string
  readonly modelo: string
} {
  const primeiro = aplicacao.configuracao.provedores.find((item) => item.ligado)
  if (!primeiro) {
    return { id: 'nenhum', modelo: 'indisponível' }
  }
  return { id: primeiro.id, modelo: primeiro.modelo }
}

function iniciarNovaSessao(aplicacao: AplicacaoMontada, estado: EstadoDaSessaoTui): void {
  estado.historico = []
  estado.sessao = aplicacao.sessaoAtiva.criarNova(`sessao-${Date.now()}`)
}

async function mapearAcaoDeComandoParaTui(
  acao: AcaoDeComandoDeBarra,
  aplicacao: AplicacaoMontada,
  estado: EstadoDaSessaoTui,
): Promise<ResultadoDeEnvioDaTui> {
  switch (acao.tipo) {
    case 'encerrar':
      return { tipo: 'encerrar' }
    case 'limpar_contexto':
      estado.historico = []
      return { tipo: 'continuar', limpar: true, textoSistema: acao.texto }
    case 'nova_sessao':
      iniciarNovaSessao(aplicacao, estado)
      return {
        tipo: 'continuar',
        limpar: true,
        tituloDaSessao: estado.sessao.titulo,
        textoSistema: acao.texto,
      }
    case 'trocar_modelo':
      aplicacao.trocarModelo(acao.provedorId, acao.modelo)
      return {
        tipo: 'continuar',
        provedorAtivo: acao.provedorId,
        ...(acao.modelo !== undefined ? { modeloAtivo: acao.modelo } : {}),
        textoSistema: acao.texto,
      }
    case 'retomar_sessao': {
      const carregada = await aplicacao.sessaoAtiva.retomar(acao.sessaoId)
      if (carregada) {
        estado.sessao = carregada
        estado.historico = carregada.mensagens
      }
      return {
        tipo: 'continuar',
        limpar: true,
        tituloDaSessao: estado.sessao.titulo,
        textoSistema: acao.texto,
      }
    }
    case 'trocar_tema':
      return {
        tipo: 'continuar',
        ...(acao.tema !== undefined ? { tema: acao.tema } : { alternarTema: true }),
        textoSistema: acao.texto,
      }
    case 'mensagem':
      return { tipo: 'continuar', textoSistema: acao.texto }
  }
}

function criarManipuladorDeEntradaTui(
  aplicacao: AplicacaoMontada,
  estado: EstadoDaSessaoTui,
): (entrada: string, sinal: AbortSignal) => Promise<ResultadoDeEnvioDaTui> {
  return async (entrada: string, sinal: AbortSignal): Promise<ResultadoDeEnvioDaTui> => {
    if (aplicacao.comandosDeBarra.ehComandoDeBarra(entrada)) {
      const contexto = aplicacao.criarContextoDeComando(estado.sessao.id)
      const acao = await aplicacao.comandosDeBarra.executar(entrada, contexto)
      return await mapearAcaoDeComandoParaTui(acao, aplicacao, estado)
    }
    aplicacao.criarContextoDeComando(estado.sessao.id)
    try {
      const resultado = await aplicacao.loop.executar(entrada, {
        historicoAnterior: estado.historico,
        sinalDeCancelamento: sinal,
      })
      if (sinal.aborted) {
        return { tipo: 'continuar' }
      }
      estado.historico = resultado.historico
      estado.sessao = await aplicacao.sessaoAtiva.registrarHistorico(
        estado.sessao,
        resultado.historico,
      )
      return {
        tipo: 'continuar',
        respostaFinal: resultado.respostaFinal,
        tituloDaSessao: estado.sessao.titulo,
      }
    } catch (erro) {
      if (sinal.aborted) {
        return { tipo: 'continuar' }
      }
      throw erro
    }
  }
}

function criarFonteDoPainel(aplicacao: AplicacaoMontada, estado: EstadoDaSessaoTui) {
  return {
    obterEstadosDosProvedores: () =>
      aplicacao.criarContextoDeComando(estado.sessao.id).listarEstadosDosProvedores(),
    obterResumoDeUso: () => aplicacao.criarContextoDeComando(estado.sessao.id).resumirUso(),
  }
}

export async function executarModoTui(
  aplicacao: AplicacaoMontada,
  iniciador?: (opcoes: OpcoesParaIniciarTui) => Promise<void>,
  ponteDeAprovacao?: PonteDeAprovacao,
): Promise<number> {
  const iniciar = iniciador ?? iniciarTui
  const provedorInicial = obterProvedorInicial(aplicacao)
  const estado: EstadoDaSessaoTui = {
    sessao: aplicacao.sessaoAtiva.criarNova(`sessao-${Date.now()}`),
    historico: [],
  }
  const atalhosPersonalizados = carregarAtalhosPersonalizados(
    aplicacao.diretorioDoProjeto,
    aplicacao.diretorioHome,
  )
  await iniciar({
    barramento: aplicacao.barramento,
    ambiente: process.env,
    provedorInicial: provedorInicial.id,
    modeloInicial: provedorInicial.modelo,
    tituloInicialDaSessao: estado.sessao.titulo,
    comandos: aplicacao.comandosDeBarra.listar(),
    sugerirArquivos: criarSugestorDeArquivosDoProjeto(aplicacao.sistemaDeArquivos),
    fonteDoPainel: criarFonteDoPainel(aplicacao, estado),
    ...(ponteDeAprovacao !== undefined ? { ponteDeAprovacao } : {}),
    ...(atalhosPersonalizados !== undefined ? { atalhosPersonalizados } : {}),
    ...(process.stdout.columns ? { larguraInicial: process.stdout.columns } : {}),
    ...(process.stdout.rows ? { alturaInicial: process.stdout.rows } : {}),
    aoEnviarEntrada: criarManipuladorDeEntradaTui(aplicacao, estado),
  })
  return 0
}
