import { criarFerramentasDaAplicacao } from '@executavel/composicao/criarFerramentasDaAplicacao'
import {
  criarInfraestruturaDaAplicacao,
  criarPoolDaAplicacao,
  type InfraestruturaDaAplicacao,
  obterMenorLimiteDeContexto,
} from '@executavel/composicao/criarInfraestruturaDaAplicacao'
import { resolverCaminhoDeProvedores } from '@executavel/composicao/resolverCaminhoDeProvedores'
import {
  AvaliadorDePermissao,
  type BarramentoDeEventosEmMemoria,
  type ClienteDeProvedor,
  CompactadorDeHistorico,
  type ConfiguracaoDoHivecode,
  type ContextoDeComandoDeBarra,
  carregarPromptDeSistema,
  criarRegistroPadraoDeComandosDeBarra,
  ExecutorDeComandosLocal,
  FonteDeConfiguracaoEmArquivo,
  LoopDoAgente,
  type PoolDeProvedores,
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

async function criarLoopDaAplicacao(params: ParametrosDoLoop): Promise<LoopDoAgente> {
  const { infra, configuracao, opcoes } = params
  return new LoopDoAgente({
    cliente: {
      id: 'cliente-ativo',
      conversar: (pedido) => params.obterCliente().conversar(pedido),
    },
    registroDeFerramentas: criarFerramentasDaAplicacao({
      sistemaDeArquivos: infra.sistemaDeArquivos,
      executorDeComandos: new ExecutorDeComandosLocal(),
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
      ...(opcoes.solicitador ? { solicitador: opcoes.solicitador } : {}),
    }),
    barramentoDeEventos: infra.barramento,
    resolvedorDeChaves: infra.leitorDeChaves,
    sistemaDeArquivos: infra.sistemaDeArquivos,
    compactadorDeHistorico: new CompactadorDeHistorico({
      limiteDeContextoEmTokens: obterMenorLimiteDeContexto(configuracao.provedores),
    }),
  })
}

function reordenarProvedoresParaModelo(
  configuracao: ConfiguracaoDoHivecode,
  provedorId: string,
  modelo?: string,
): ConfiguracaoDoHivecode {
  return {
    provedores: configuracao.provedores.map((item) =>
      item.id === provedorId
        ? { ...item, prioridade: 0, ligado: true, modelo: modelo ?? item.modelo }
        : item,
    ),
  }
}

function montarContextoDeComando(
  infra: InfraestruturaDaAplicacao,
  comandosDeBarra: RegistroDeComandosDeBarra,
  obterPool: () => PoolDeProvedores,
  sessaoId: string,
): ContextoDeComandoDeBarra {
  return {
    sessaoAtualId: sessaoId,
    listarEstadosDosProvedores: () => obterPool().listarEstados(),
    resumirUso: () => infra.registradorDeUso.resumirPorProvedor(),
    desfazerUltimaAlteracao: () => infra.historicoDeAlteracoes.desfazerUltima(sessaoId),
    listarSessoes: () => infra.sessaoAtiva.listar(),
    existeSessao: async (id: string) => (await infra.sessaoAtiva.retomar(id)) !== undefined,
    listarComandos: () => comandosDeBarra.listar(),
  }
}

export async function montarAplicacao(opcoes: OpcoesDeMontagem = {}): Promise<AplicacaoMontada> {
  const infra = criarInfraestruturaDaAplicacao(opcoes.diretorioDoProjeto, opcoes.diretorioHome)
  const caminhoProviders = resolverCaminhoDeProvedores({
    diretorioDoProjeto: infra.diretorioDoProjeto,
    diretorioHome: infra.diretorioHome,
    ...(opcoes.caminhoProviders !== undefined ? { caminhoExplicito: opcoes.caminhoProviders } : {}),
  })
  const configuracao = await new FonteDeConfiguracaoEmArquivo(caminhoProviders).carregar()
  let poolAtual = criarPoolDaAplicacao(infra, configuracao, opcoes.buscarHttp)
  let sessaoAtualId = 'sessao-inicial'
  const loop = await criarLoopDaAplicacao({
    infra,
    configuracao,
    opcoes,
    obterCliente: () => opcoes.clienteSubstituto ?? poolAtual,
    obterSessaoAtualId: () => sessaoAtualId,
  })
  const comandosDeBarra = criarRegistroPadraoDeComandosDeBarra()
  infra.logger.registrar('info', 'Aplicação Hivecode montada', {
    provedores: configuracao.provedores.length,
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
    criarContextoDeComando: (sessaoId: string) => {
      sessaoAtualId = sessaoId
      return montarContextoDeComando(infra, comandosDeBarra, () => poolAtual, sessaoId)
    },
    trocarModelo: (provedorId: string, modelo?: string) => {
      if (!configuracao.provedores.some((item) => item.id === provedorId)) {
        return false
      }
      const reordenadas = reordenarProvedoresParaModelo(configuracao, provedorId, modelo)
      poolAtual = criarPoolDaAplicacao(infra, reordenadas, opcoes.buscarHttp)
      return true
    },
    encerrar: () => {
      infra.registradorDeUso.fechar()
      infra.repositorioDeSessao.fechar()
    },
  }
}
