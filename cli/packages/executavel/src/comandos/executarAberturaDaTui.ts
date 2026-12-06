import { criarGestorDeAbas, obterAbaInicial } from '@executavel/abas/GestorDeAbas'
import {
  instalarSinaisDeEncerramento,
  type MotivoDeEncerramento,
} from '@executavel/comandos/encerrarComSeguranca'
import type { OpcoesDoModoInterativo } from '@executavel/comandos/executarModoInterativo'
import { criarEncerradorDaSessao, montarOpcoesDaTui } from '@executavel/comandos/executarModoTui'
import { resolverRetomadaInicial } from '@executavel/comandos/executarRetomada'
import { vincularNaAbertura } from '@executavel/comandos/vincularNaAbertura'
import { criarPonteDeAprovacao } from '@executavel/composicao/criarPonteDeAprovacao'
import { type AplicacaoMontada, montarAplicacao } from '@executavel/composicao/montarAplicacao'
import { carregarConfiguracaoDeUsuario, type Sessao } from '@hivecode/core'
import {
  type AberturaDaTui,
  type IoDeAbertura,
  iniciarTui,
  normalizarNomeDoTema,
  type OpcoesParaIniciarTui,
} from '@hivecode/tui'

async function retomarNaAbertura(
  io: IoDeAbertura,
  aplicacao: AplicacaoMontada,
  opcoes: OpcoesDoModoInterativo,
): Promise<Sessao | undefined | 'cancelar'> {
  const retomada = await resolverRetomadaInicial(
    aplicacao,
    opcoes.retomada ?? { continuarMaisRecente: false },
    async (pergunta) => ((await io.confirmar(pergunta)) ? 's' : 'n'),
  )
  if (retomada.erro) {
    io.definirLinhas([retomada.erro])
    await io.lerLinha('Enter para sair')
    return 'cancelar'
  }
  if (retomada.aviso) {
    io.definirLinhas([retomada.aviso])
    await io.lerLinha('Enter para continuar')
  }
  return retomada.sessao
}

function temaDaAbertura(diretorioHome?: string): AberturaDaTui['temaInicial'] {
  return normalizarNomeDoTema(carregarConfiguracaoDeUsuario(diretorioHome).tema)
}

export async function executarAberturaDaTui(opcoes: OpcoesDoModoInterativo): Promise<number> {
  const ponte = criarPonteDeAprovacao()
  const home = opcoes.montagem?.diretorioHome
  let aplicacao: AplicacaoMontada | undefined
  let encerrarTui: (() => void) | undefined
  let encerrarComSeguranca: ((motivo: MotivoDeEncerramento) => Promise<number>) | undefined
  let removerSinais = () => {}
  let cancelado = false
  const tema = temaDaAbertura(home)
  try {
    await iniciarTui({
      ambiente: process.env,
      ...(tema !== undefined ? { temaInicial: tema } : {}),
      ...(process.stdout.columns ? { larguraInicial: process.stdout.columns } : {}),
      ...(process.stdout.rows ? { alturaInicial: process.stdout.rows } : {}),
      registrarEncerramento: (fn) => {
        encerrarTui = fn
      },
      conduzirAbertura: (io) =>
        conduzir(io, opcoes, ponte, {
          definirAplicacao: (valor) => {
            aplicacao = valor
          },
          definirEncerramento: (fn) => {
            encerrarComSeguranca = fn
            removerSinais = instalarSinaisDeEncerramento(fn)
          },
          marcarCancelado: () => {
            cancelado = true
          },
          interromper: () => encerrarTui?.(),
        }),
    })
    if (cancelado || !encerrarComSeguranca) {
      return 1
    }
    return await encerrarComSeguranca('normal')
  } finally {
    removerSinais()
    if (cancelado) {
      aplicacao?.encerrar()
    }
  }
}

type ApoioDaAbertura = {
  readonly definirAplicacao: (aplicacao: AplicacaoMontada) => void
  readonly definirEncerramento: (fn: (motivo: MotivoDeEncerramento) => Promise<number>) => void
  readonly marcarCancelado: () => void
  readonly interromper: () => void
}

async function conduzir(
  io: IoDeAbertura,
  opcoes: OpcoesDoModoInterativo,
  ponte: ReturnType<typeof criarPonteDeAprovacao>,
  apoio: ApoioDaAbertura,
): Promise<OpcoesParaIniciarTui | null> {
  if (!(await vincularNaAbertura(io, opcoes.montagem?.diretorioHome))) {
    apoio.marcarCancelado()
    return null
  }
  io.definirTitulo('Hivecode')
  io.definirLinhas(['Sincronizando com a web...'])
  const aplicacao = await (opcoes.criarAplicacao ?? montarAplicacao)({
    solicitador: ponte,
    ...opcoes.montagem,
  })
  apoio.definirAplicacao(aplicacao)
  const sessao = await retomarNaAbertura(io, aplicacao, opcoes)
  if (sessao === 'cancelar') {
    apoio.marcarCancelado()
    return null
  }
  return opcoesDaSessao(aplicacao, ponte, sessao, apoio)
}

function opcoesDaSessao(
  aplicacao: AplicacaoMontada,
  ponte: ReturnType<typeof criarPonteDeAprovacao>,
  sessao: Sessao | undefined,
  apoio: ApoioDaAbertura,
): OpcoesParaIniciarTui {
  const gestor = criarGestorDeAbas(aplicacao, sessao)
  let abaAtivaId = obterAbaInicial(gestor).id
  apoio.definirEncerramento(
    criarEncerradorDaSessao({
      aplicacao,
      gestor,
      obterAbaAtivaId: () => abaAtivaId,
      interromper: apoio.interromper,
      modoReal: true,
    }),
  )
  return montarOpcoesDaTui(aplicacao, gestor, {
    obterAbaAtiva: () => abaAtivaId,
    definirAbaAtiva: (id) => {
      abaAtivaId = id
    },
    registrarEncerramento: () => {},
    ponteDeAprovacao: ponte,
    ...(sessao !== undefined ? { sessaoInicial: sessao } : {}),
  })
}
