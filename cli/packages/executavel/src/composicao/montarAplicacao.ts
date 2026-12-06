import { criarControlesMutaveis } from '@executavel/composicao/controlesDaAplicacaoMontada'
import { criarFerramentasDaAplicacao } from '@executavel/composicao/criarFerramentasDaAplicacao'
import {
  criarExtensorDePassos,
  criarInfraestruturaDaAplicacao,
  criarPoolDaAplicacao,
  type InfraestruturaDaAplicacao,
  obterMenorLimiteDeContexto,
} from '@executavel/composicao/criarInfraestruturaDaAplicacao'
import { mesclarConfiguracaoComWeb } from '@executavel/composicao/mesclarConfiguracaoComWeb'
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
  construirAmbienteSeguro,
  criarRegistroPadraoDeComandosDeBarra,
  ExecutorDeComandosLocal,
  FonteDeConfiguracaoEmArquivo,
  LoopDoAgente,
  obterCaminhoPadraoDeCapacidades,
  type RegistroDeComandosDeBarra,
  type SessaoAtiva,
  type SistemaDeArquivos,
  type SolicitadorDeAprovacao,
  VerificadorDeProjeto,
} from '@hivecode/core'

export type OpcoesDeMontagem = {
  readonly diretorioDoProjeto?: string
  readonly diretorioHome?: string
  readonly caminhoProviders?: string
  readonly modoAutomatico?: boolean
  readonly solicitador?: SolicitadorDeAprovacao
  readonly buscarHttp?: typeof fetch
  readonly clienteSubstituto?: ClienteDeProvedor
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

function criarExecutorSeguro(
  configuracao: ConfiguracaoDoHivecode,
  permitir: readonly string[],
): ExecutorDeComandosLocal {
  return new ExecutorDeComandosLocal(
    construirAmbienteSeguro({
      ambiente: process.env,
      variaveisBloqueadas: configuracao.provedores.map((p) => p.variavelDaChave),
      permitir,
    }),
  )
}

function criarVerificadorDoLoop(
  infra: InfraestruturaDaAplicacao,
  executorDeComandos: ExecutorDeComandosLocal,
  verificacao: ReturnType<typeof carregarConfiguracaoDeProjeto>['verificacao'],
): VerificadorDeProjeto {
  return new VerificadorDeProjeto({
    configuracao: verificacao ?? {
      comandos: [],
      quando: 'apos_editar',
      tempoLimiteMs: 180_000,
      rodadasDeCorrecao: 2,
    },
    executorDeComandos,
    sistemaDeArquivos: infra.sistemaDeArquivos,
    barramentoDeEventos: infra.barramento,
    segredos: infra.leitorDeChaves.listarSegredosConhecidos(),
  })
}

async function criarLoopDaAplicacao(params: ParametrosDoLoop): Promise<LoopDoAgente> {
  const { infra, configuracao, opcoes } = params
  const configProjeto = carregarConfiguracaoDeProjeto(infra.diretorioDoProjeto)
  const configUsuario = carregarConfiguracaoDeUsuario(infra.diretorioHome)
  const limiteDePassos = configProjeto.limiteDePassos ?? configUsuario.limiteDePassos
  const executor = criarExecutorSeguro(configuracao, configProjeto.ambiente?.permitir ?? [])
  const verificador = criarVerificadorDoLoop(infra, executor, configProjeto.verificacao)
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
    ...(limiteDePassos !== undefined ? { limiteDePassos } : {}),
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
  const capacidades = carregarCapacidadesDeArquivo(
    obterCaminhoPadraoDeCapacidades(infra.diretorioHome),
  )
  return await mesclarConfiguracaoComWeb({
    diretorioHome: infra.diretorioHome,
    configuracaoLocal: aplicarCapacidadesNaConfiguracao(base, capacidades),
    leitorDeChaves: infra.leitorDeChaves,
    tentarSincronizarOnline: opcoes.clienteSubstituto === undefined,
    ...(opcoes.buscarHttp !== undefined ? { buscarHttp: opcoes.buscarHttp } : {}),
  })
}

export async function montarAplicacao(opcoes: OpcoesDeMontagem = {}): Promise<AplicacaoMontada> {
  const inicio = performance.now()
  const infra = criarInfraestruturaDaAplicacao(opcoes.diretorioDoProjeto, opcoes.diretorioHome)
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
