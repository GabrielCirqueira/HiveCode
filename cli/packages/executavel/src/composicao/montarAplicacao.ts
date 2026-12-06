import { enviarRelatoriosPendentesDoInicio } from '@executavel/comandos/executarReportar'
import { criarControlesMutaveis } from '@executavel/composicao/controlesDaAplicacaoMontada'
import { criarFerramentasDaAplicacao } from '@executavel/composicao/criarFerramentasDaAplicacao'
import {
  criarExecutorSeguro,
  criarExtensorDePassos,
  criarInfraestruturaDaAplicacao,
  criarPoolDaAplicacao,
  criarVerificadorDoLoop,
  type InfraestruturaDaAplicacao,
  obterMenorLimiteDeContexto,
} from '@executavel/composicao/criarInfraestruturaDaAplicacao'
import { definirModoOffline } from '@executavel/composicao/ligarSincronizacaoDaSessao'
import { mesclarConfiguracaoComWeb } from '@executavel/composicao/mesclarConfiguracaoComWeb'
import { lerPreferenciasDaWeb, verificacaoDaWeb } from '@executavel/composicao/preferenciasDaWeb'
import { resolverCaminhoDeProvedores } from '@executavel/composicao/resolverCaminhoDeProvedores'
import {
  AvaliadorDePermissao,
  aplicarCapacidadesNaConfiguracao,
  type BarramentoDeEventosEmMemoria,
  type ClienteDeProvedor,
  CompactadorDeHistorico,
  type ConfiguracaoDoHivecode,
  type ContextoDeComandoDeBarra,
  carregarCapacidadesDeArquivo,
  carregarConfiguracaoDeProjeto,
  carregarConfiguracaoDeUsuario,
  carregarPromptDeSistema,
  criarRegistroPadraoDeComandosDeBarra,
  FonteDeConfiguracaoEmArquivo,
  LoopDoAgente,
  obterCaminhoPadraoDeCapacidades,
  type RegistroDeComandosDeBarra,
  type SessaoAtiva,
  type SistemaDeArquivos,
  type SolicitadorDeAprovacao,
} from '@hivecode/core'

export type OpcoesDeMontagem = {
  readonly diretorioDoProjeto?: string
  readonly diretorioHome?: string
  readonly caminhoProviders?: string
  readonly modoAutomatico?: boolean
  readonly solicitador?: SolicitadorDeAprovacao
  readonly buscarHttp?: typeof fetch
  readonly clienteSubstituto?: ClienteDeProvedor
  readonly offline?: boolean
}

export type AplicacaoMontada = {
  readonly configuracao: ConfiguracaoDoHivecode
  readonly barramento: BarramentoDeEventosEmMemoria
  readonly loop: LoopDoAgente
  readonly sessaoAtiva: SessaoAtiva
  readonly comandosDeBarra: RegistroDeComandosDeBarra
  readonly sistemaDeArquivos: SistemaDeArquivos
  readonly diretorioDoProjeto: string
  readonly diretorioHome: string
  readonly tempoDeMontagemMs: number
  readonly criarContextoDeComando: (sessaoId: string) => ContextoDeComandoDeBarra
  readonly trocarModelo: (provedorId: string, modelo?: string) => boolean
  readonly encerrar: () => void
}

type ParametrosDoLoop = {
  readonly infra: InfraestruturaDaAplicacao
  readonly configuracao: ConfiguracaoDoHivecode
  readonly opcoes: OpcoesDeMontagem
  readonly obterCliente: () => ClienteDeProvedor
  readonly obterSessaoAtualId: () => string
}

function ajustesDoProjeto(diretorioDoProjeto: string, diretorioHome: string) {
  const configProjeto = carregarConfiguracaoDeProjeto(diretorioDoProjeto)
  const configUsuario = carregarConfiguracaoDeUsuario(diretorioHome)
  const web = lerPreferenciasDaWeb(diretorioHome)
  return {
    ambiente: configProjeto.ambiente?.permitir ?? [],
    limiteDePassos:
      configProjeto.limiteDePassos ?? web.limiteDePassos ?? configUsuario.limiteDePassos,
    verificacao: configProjeto.verificacao ?? verificacaoDaWeb(web.verificacaoQuando),
  }
}

async function criarLoopDaAplicacao(params: ParametrosDoLoop): Promise<LoopDoAgente> {
  const { infra, configuracao, opcoes } = params
  const ajustes = ajustesDoProjeto(infra.diretorioDoProjeto, infra.diretorioHome)
  const executor = criarExecutorSeguro(configuracao, ajustes.ambiente)
  const verificador = criarVerificadorDoLoop(infra, executor, ajustes.verificacao)
  const aoAtingirLimiteDePassos = criarExtensorDePassos(opcoes.solicitador)
  return new LoopDoAgente({
    cliente: {
      id: 'cliente-ativo',
      conversar: (pedido) => params.obterCliente().conversar(pedido),
    },
    registroDeFerramentas: criarFerramentasDaAplicacao({
      sistemaDeArquivos: infra.sistemaDeArquivos,
      executorDeComandos: executor,
      resolvedorDeChaves: infra.leitorDeChaves,
      historicoDeAlteracoes: infra.historicoDeAlteracoes,
      barramentoDeEventos: infra.barramento,
      obterSessaoAtualId: params.obterSessaoAtualId,
    }),
    raizDoProjeto: infra.diretorioDoProjeto,
    promptDeSistema: await carregarPromptDeSistema({
      sistemaDeArquivos: infra.sistemaDeArquivos,
      raizDoProjeto: infra.diretorioDoProjeto,
      segredos: infra.leitorDeChaves.listarSegredosConhecidos(),
    }),
    avaliadorDePermissao: new AvaliadorDePermissao({
      modoAutomatico: opcoes.modoAutomatico ?? false,
      barramentoDeEventos: infra.barramento,
      resolvedorDeChaves: infra.leitorDeChaves,
      ...(opcoes.solicitador ? { solicitador: opcoes.solicitador } : {}),
    }),
    barramentoDeEventos: infra.barramento,
    resolvedorDeChaves: infra.leitorDeChaves,
    sistemaDeArquivos: infra.sistemaDeArquivos,
    compactadorDeHistorico: new CompactadorDeHistorico({
      limiteDeContextoEmTokens: obterMenorLimiteDeContexto(configuracao.provedores),
    }),
    ...(verificador ? { verificadorDeProjeto: verificador } : {}),
    ...(ajustes.limiteDePassos !== undefined ? { limiteDePassos: ajustes.limiteDePassos } : {}),
    ...(aoAtingirLimiteDePassos ? { aoAtingirLimiteDePassos } : {}),
  })
}

async function carregarConfiguracaoFinal(
  infra: InfraestruturaDaAplicacao,
  opcoes: OpcoesDeMontagem,
): Promise<ConfiguracaoDoHivecode> {
  const caminhoProviders = resolverCaminhoDeProvedores({
    diretorioDoProjeto: infra.diretorioDoProjeto,
    diretorioHome: infra.diretorioHome,
    ...(opcoes.caminhoProviders !== undefined ? { caminhoExplicito: opcoes.caminhoProviders } : {}),
  })
  const base = await new FonteDeConfiguracaoEmArquivo(caminhoProviders).carregar()
  const cap = carregarCapacidadesDeArquivo(obterCaminhoPadraoDeCapacidades(infra.diretorioHome))
  return await mesclarConfiguracaoComWeb({
    diretorioHome: infra.diretorioHome,
    configuracaoLocal: aplicarCapacidadesNaConfiguracao(base, cap),
    leitorDeChaves: infra.leitorDeChaves,
    tentarSincronizarOnline: opcoes.offline !== true && opcoes.clienteSubstituto === undefined,
    ...(opcoes.buscarHttp !== undefined ? { buscarHttp: opcoes.buscarHttp } : {}),
    aoAvisar: (msg) => {
      infra.logger.registrar('aviso', msg)
      process.stderr.write(`⚠ ${msg}\n`)
    },
  })
}

export async function montarAplicacao(opcoes: OpcoesDeMontagem = {}): Promise<AplicacaoMontada> {
  const inicio = performance.now()
  const infra = criarInfraestruturaDaAplicacao(opcoes.diretorioDoProjeto, opcoes.diretorioHome)
  definirModoOffline(opcoes.offline === true)
  if (opcoes.offline !== true) {
    void enviarRelatoriosPendentesDoInicio(infra.diretorioHome)
  }
  const configuracao = await carregarConfiguracaoFinal(infra, opcoes)
  const estado = {
    poolAtual: criarPoolDaAplicacao(infra, configuracao, opcoes.buscarHttp),
    sessaoAtualId: 'sessao-inicial',
  }
  const comandosDeBarra = criarRegistroPadraoDeComandosDeBarra()
  const loop = await criarLoopDaAplicacao({
    infra,
    configuracao,
    opcoes,
    obterCliente: () => opcoes.clienteSubstituto ?? estado.poolAtual,
    obterSessaoAtualId: () => estado.sessaoAtualId,
  })
  const tempoDeMontagemMs = Math.round(performance.now() - inicio)
  infra.logger.registrar('info', 'Aplicação Hivecode montada', {
    provedores: configuracao.provedores.length,
    tempoDeMontagemMs,
  })
  return {
    configuracao,
    barramento: infra.barramento,
    loop,
    sessaoAtiva: infra.sessaoAtiva,
    comandosDeBarra,
    sistemaDeArquivos: infra.sistemaDeArquivos,
    diretorioDoProjeto: infra.diretorioDoProjeto,
    diretorioHome: infra.diretorioHome,
    tempoDeMontagemMs,
    ...criarControlesMutaveis({
      infra,
      configuracao,
      comandosDeBarra,
      estado,
      ...(opcoes.buscarHttp !== undefined ? { buscarHttp: opcoes.buscarHttp } : {}),
    }),
  }
}
