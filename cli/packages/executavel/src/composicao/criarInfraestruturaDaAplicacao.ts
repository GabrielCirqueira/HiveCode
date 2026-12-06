import { homedir } from 'node:os'
import { join } from 'node:path'
import {
  BarramentoDeEventosEmMemoria,
  ClienteOpenAiCompativel,
  type ConfiguracaoDeProjeto,
  type ConfiguracaoDeProvedor,
  type ConfiguracaoDoHivecode,
  construirAmbienteSeguro,
  type EntradaDeProvedorNoPool,
  ExecutorDeComandosLocal,
  HistoricoDeAlteracoes,
  LeitorDeChavesDeAmbiente,
  obterCaminhoPadraoDoBancoDeSessoes,
  obterDiretorioPadraoDeLogs,
  PoolDeProvedores,
  RegistradorDeLogsEmArquivo,
  RegistradorDeUsoSqlite,
  RelogioDoSistema,
  RepositorioDeEstadoEmMemoria,
  RepositorioDeSessaoSqlite,
  SessaoAtiva,
  SistemaDeArquivosLocal,
  VerificadorDeProjeto,
} from '@hivecode/core'

const LIMITE_DE_CONTEXTO_PADRAO = 64_000

export type InfraestruturaDaAplicacao = {
  readonly diretorioDoProjeto: string
  readonly diretorioHome: string
  readonly relogio: RelogioDoSistema
  readonly leitorDeChaves: LeitorDeChavesDeAmbiente
  readonly sistemaDeArquivos: SistemaDeArquivosLocal
  readonly barramento: BarramentoDeEventosEmMemoria
  readonly registradorDeUso: RegistradorDeUsoSqlite
  readonly repositorioDeSessao: RepositorioDeSessaoSqlite
  readonly repositorioDeEstado: RepositorioDeEstadoEmMemoria
  readonly historicoDeAlteracoes: HistoricoDeAlteracoes
  readonly sessaoAtiva: SessaoAtiva
  readonly logger: RegistradorDeLogsEmArquivo
}

export function criarInfraestruturaDaAplicacao(
  diretorioDoProjeto?: string,
  diretorioHome?: string,
): InfraestruturaDaAplicacao {
  const projeto = diretorioDoProjeto ?? process.cwd()
  const home = diretorioHome ?? homedir()
  const relogio = new RelogioDoSistema()
  const leitorDeChaves = LeitorDeChavesDeAmbiente.carregar({
    diretorioDoProjeto: projeto,
    diretorioHome: home,
  })
  const sistemaDeArquivos = new SistemaDeArquivosLocal(projeto)
  const barramento = new BarramentoDeEventosEmMemoria({ resolvedorDeChaves: leitorDeChaves })
  const registradorDeUso = new RegistradorDeUsoSqlite(
    join(home, '.local', 'share', 'hivecode', 'uso.sqlite'),
  )
  const repositorioDeSessao = new RepositorioDeSessaoSqlite(
    obterCaminhoPadraoDoBancoDeSessoes(home),
    leitorDeChaves,
  )
  return {
    diretorioDoProjeto: projeto,
    diretorioHome: home,
    relogio,
    leitorDeChaves,
    sistemaDeArquivos,
    barramento,
    registradorDeUso,
    repositorioDeSessao,
    repositorioDeEstado: new RepositorioDeEstadoEmMemoria(),
    historicoDeAlteracoes: new HistoricoDeAlteracoes(sistemaDeArquivos, relogio),
    sessaoAtiva: new SessaoAtiva(repositorioDeSessao, relogio),
    logger: new RegistradorDeLogsEmArquivo({
      diretorioDeLogs: obterDiretorioPadraoDeLogs(home),
      relogio,
      resolvedorDeChaves: leitorDeChaves,
    }),
  }
}

export function criarPoolDaAplicacao(
  infra: InfraestruturaDaAplicacao,
  configuracao: ConfiguracaoDoHivecode,
  buscarHttp?: typeof fetch,
): PoolDeProvedores {
  const entradas: EntradaDeProvedorNoPool[] = configuracao.provedores.map((provedor) => {
    const chave = infra.leitorDeChaves.obterChave(provedor.variavelDaChave)
    const cliente = new ClienteOpenAiCompativel({
      id: provedor.id,
      urlBase: provedor.urlBase,
      modelo: provedor.modelo,
      chaveDeApi: chave ?? '',
      relogio: infra.relogio,
      ...(buscarHttp ? { buscarHttp } : {}),
    })
    return { configuracao: chave ? provedor : { ...provedor, ligado: false }, cliente }
  })
  return new PoolDeProvedores({
    entradas,
    repositorioDeEstado: infra.repositorioDeEstado,
    relogio: infra.relogio,
    barramentoDeEventos: infra.barramento,
    registradorDeUso: infra.registradorDeUso,
    registradorDeLogs: infra.logger,
  })
}

export function criarExtensorDePassos(
  solicitador?: import('@hivecode/core').SolicitadorDeAprovacao,
): ((passos: number, limiteAtual: number) => Promise<number | undefined>) | undefined {
  if (!solicitador) return undefined
  return async (_passos: number, limiteAtual: number) => {
    const decisao = await solicitador.solicitar({
      acao: 'continuarPassos',
      alvo: '+10 passos',
      detalhe: `Limite de ${limiteAtual} passos atingido. Continuar mais 10 passos?`,
    })
    return decisao === 'permitir_uma_vez' || decisao === 'permitir_sempre' ? 10 : undefined
  }
}

export function criarExecutorSeguro(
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

export function criarVerificadorDoLoop(
  infra: InfraestruturaDaAplicacao,
  executorDeComandos: ExecutorDeComandosLocal,
  verificacao: ConfiguracaoDeProjeto['verificacao'],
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

export function obterMenorLimiteDeContexto(provedores: readonly ConfiguracaoDeProvedor[]): number {
  const limites = provedores
    .filter((item) => item.ligado)
    .map((item) => {
      const candidatos = [item.limiteDeContexto, item.limiteDeTokensPorRequisicao].filter(
        (v): v is number => v !== undefined && v > 0,
      )
      return candidatos.length > 0 ? Math.min(...candidatos) : undefined
    })
    .filter((v): v is number => v !== undefined)
  return limites.length > 0 ? Math.min(...limites) : LIMITE_DE_CONTEXTO_PADRAO
}
