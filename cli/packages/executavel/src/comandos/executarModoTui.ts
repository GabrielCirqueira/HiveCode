import {
  criarGestorDeAbas,
  type GestorDeAbas,
  obterAbaInicial,
} from '@executavel/abas/GestorDeAbas'
import {
  criarEncerradorSeguro,
  instalarSinaisDeEncerramento,
  SEQUENCIA_RESTAURAR_TERMINAL,
} from '@executavel/comandos/encerrarComSeguranca'
import { executarEntradaDaAba } from '@executavel/comandos/mapearAcaoDaAba'
import { carregarAtalhosPersonalizados } from '@executavel/composicao/carregarAtalhosPersonalizados'
import type { PonteDeAprovacao } from '@executavel/composicao/criarPonteDeAprovacao'
import {
  descarregarSessoesObservadas,
  estadoDaWeb,
} from '@executavel/composicao/ligarSincronizacaoDaSessao'
import type { AplicacaoMontada } from '@executavel/composicao/montarAplicacao'
import { criarSugestorDeArquivosDoProjeto } from '@executavel/composicao/sugerirArquivosDoProjeto'
import {
  carregarConfiguracaoDeUsuario,
  escolherProvedorInicial,
  type Sessao,
  salvarConfiguracaoDeUsuario,
} from '@hivecode/core'
import {
  hidratarItensDaSessao,
  iniciarTui,
  normalizarNomeDoTema,
  type OpcoesParaIniciarTui,
} from '@hivecode/tui'

type ContextoDoEncerrador = {
  readonly aplicacao: AplicacaoMontada
  readonly gestor: GestorDeAbas
  readonly obterAbaAtivaId: () => string
  readonly interromper: () => void
  readonly modoReal: boolean
}

function obterProvedorInicial(aplicacao: AplicacaoMontada): {
  readonly id: string
  readonly modelo: string
} {
  const primeiro = escolherProvedorInicial(aplicacao.configuracao.provedores)
  return primeiro
    ? { id: primeiro.id, modelo: primeiro.modelo }
    : { id: 'nenhum', modelo: 'indisponível' }
}

function criarFonteDoPainel(aplicacao: AplicacaoMontada, obterSessaoId: () => string) {
  return {
    obterEstadosDosProvedores: () =>
      aplicacao.criarContextoDeComando(obterSessaoId()).listarEstadosDosProvedores(),
    obterResumoDeUso: () => aplicacao.criarContextoDeComando(obterSessaoId()).resumirUso(),
  }
}

function obterSessaoParaRetomar(gestor: GestorDeAbas, abaAtivaId: string): string | undefined {
  try {
    const estado = gestor.obter(abaAtivaId)
    return estado.historico.length > 0 ? estado.sessao.id : undefined
  } catch {
    return undefined
  }
}

export function criarEncerradorDaSessao(ctx: ContextoDoEncerrador) {
  return criarEncerradorSeguro({
    interromperExecucao: ctx.interromper,
    salvarSessoes: async () => {
      await ctx.aplicacao.sessaoAtiva.aguardarSalvamentosPendentes()
      await descarregarSessoesObservadas()
    },
    restaurarTerminal: () => {
      if (process.stdout.isTTY) {
        process.stdout.write(SEQUENCIA_RESTAURAR_TERMINAL)
      }
    },
    obterSessaoParaRetomar: () => obterSessaoParaRetomar(ctx.gestor, ctx.obterAbaAtivaId()),
    escreverSaida: (texto) => {
      if (ctx.modoReal) {
        process.stdout.write(texto)
      }
    },
    encerrarAplicacao: () => {
      if (ctx.modoReal) {
        ctx.aplicacao.encerrar()
      }
    },
    finalizarProcesso: (codigo) => process.exit(codigo),
  })
}

function lerPreferenciasDaTui(aplicacao: AplicacaoMontada) {
  const cfg = carregarConfiguracaoDeUsuario(aplicacao.diretorioHome)
  const atalhos = carregarAtalhosPersonalizados(
    aplicacao.diretorioDoProjeto,
    aplicacao.diretorioHome,
  )
  const temaInicial = normalizarNomeDoTema(cfg.tema)
  return {
    ...(temaInicial !== undefined ? { temaInicial } : {}),
    aoSalvarTema: (tema: string) => salvarConfiguracaoDeUsuario({ tema }, aplicacao.diretorioHome),
    modoDeFerramentasInicial: cfg.modoDeFerramentas,
    animacoes: cfg.animacoes,
    copiarAoSelecionar: cfg.copiarAoSelecionar,
    mouse: cfg.mouse,
    ...(cfg.limiteDePassos !== undefined ? { limiteDePassos: cfg.limiteDePassos } : {}),
    ...(cfg.perfilWeb !== undefined ? { perfilWeb: cfg.perfilWeb } : {}),
    ...(atalhos !== undefined ? { atalhosPersonalizados: atalhos } : {}),
  }
}

export function montarOpcoesDaTui(
  aplicacao: AplicacaoMontada,
  gestor: GestorDeAbas,
  controles: {
    readonly obterAbaAtiva: () => string
    readonly definirAbaAtiva: (id: string) => void
    readonly registrarEncerramento: (fn: () => void) => void
    readonly ponteDeAprovacao?: PonteDeAprovacao
    readonly sessaoInicial?: Sessao
  },
): OpcoesParaIniciarTui {
  const provedorInicial = obterProvedorInicial(aplicacao)
  const inicial = obterAbaInicial(gestor)
  const itensIniciais = controles.sessaoInicial
    ? hidratarItensDaSessao(controles.sessaoInicial.mensagens)
    : undefined
  return {
    barramento: aplicacao.barramento,
    ambiente: process.env,
    provedorInicial: controles.sessaoInicial?.provedorFixo ?? provedorInicial.id,
    modeloInicial: controles.sessaoInicial?.modeloFixo ?? provedorInicial.modelo,
    tituloInicialDaSessao: inicial.titulo,
    abaInicialId: inicial.id,
    diretorioDoProjeto: aplicacao.diretorioDoProjeto,
    listarSessoes: () => aplicacao.sessaoAtiva.listar(),
    ...(itensIniciais !== undefined ? { itensIniciais } : {}),
    ...lerPreferenciasDaTui(aplicacao),
    comandos: aplicacao.comandosDeBarra.listar(),
    sugerirArquivos: criarSugestorDeArquivosDoProjeto(
      aplicacao.sistemaDeArquivos,
      aplicacao.diretorioDoProjeto,
    ),
    obterEstadoDaWeb: estadoDaWeb,
    fonteDoPainel: criarFonteDoPainel(
      aplicacao,
      () => gestor.obter(controles.obterAbaAtiva()).sessao.id,
    ),
    aoRegistrarEncerramento: controles.registrarEncerramento,
    ...(controles.ponteDeAprovacao !== undefined
      ? { ponteDeAprovacao: controles.ponteDeAprovacao }
      : {}),
    ...(process.stdout.columns ? { larguraInicial: process.stdout.columns } : {}),
    ...(process.stdout.rows ? { alturaInicial: process.stdout.rows } : {}),
    aoCriarAbaBackend: () => gestor.criar(),
    aoEnviarEntrada: async (abaId, entrada, sinal) => {
      controles.definirAbaAtiva(abaId)
      return await executarEntradaDaAba(entrada, sinal, { aplicacao, gestor, abaId })
    },
  }
}

export async function executarModoTui(
  aplicacao: AplicacaoMontada,
  iniciador?: (opcoes: OpcoesParaIniciarTui) => Promise<void>,
  ponteDeAprovacao?: PonteDeAprovacao,
  sessaoInicial?: Sessao,
): Promise<number> {
  const iniciar = iniciador ?? iniciarTui
  const gestor = criarGestorDeAbas(aplicacao, sessaoInicial)
  let abaAtivaId = obterAbaInicial(gestor).id
  let encerrarTui: (() => void) | undefined
  const modoReal = iniciador === undefined
  const encerrarComSeguranca = criarEncerradorDaSessao({
    aplicacao,
    gestor,
    obterAbaAtivaId: () => abaAtivaId,
    interromper: () => encerrarTui?.(),
    modoReal,
  })
  const removerSinais = modoReal ? instalarSinaisDeEncerramento(encerrarComSeguranca) : () => {}
  try {
    await iniciar(
      montarOpcoesDaTui(aplicacao, gestor, {
        obterAbaAtiva: () => abaAtivaId,
        definirAbaAtiva: (id) => {
          abaAtivaId = id
        },
        registrarEncerramento: (fn) => {
          encerrarTui = fn
        },
        ...(ponteDeAprovacao !== undefined ? { ponteDeAprovacao } : {}),
        ...(sessaoInicial !== undefined ? { sessaoInicial } : {}),
      }),
    )
    return await encerrarComSeguranca('normal')
  } finally {
    removerSinais()
  }
}
