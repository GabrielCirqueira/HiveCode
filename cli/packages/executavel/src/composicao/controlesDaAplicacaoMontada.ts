import { textoDoRelatorioDaSessao } from '@executavel/comandos/executarReportar'
import { executarStatus } from '@executavel/comandos/executarStatus'
import {
  criarPoolDaAplicacao,
  type InfraestruturaDaAplicacao,
} from '@executavel/composicao/criarInfraestruturaDaAplicacao'
import { marcarSessaoPrivada } from '@executavel/composicao/ligarSincronizacaoDaSessao'
import type {
  ConfiguracaoDoHivecode,
  ContextoDeComandoDeBarra,
  PoolDeProvedores,
  RegistroDeComandosDeBarra,
} from '@hivecode/core'

type ControlesDaAplicacao = {
  readonly criarContextoDeComando: (sessaoId: string) => ContextoDeComandoDeBarra
  readonly trocarModelo: (provedorId: string, modelo?: string) => boolean
  readonly encerrar: () => void
}

type EstadoMutavelDaMontagem = {
  poolAtual: PoolDeProvedores
  sessaoAtualId: string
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
    obterStatusDaConta: async () =>
      (await executarStatus({ diretorioHome: infra.diretorioHome })).saida.trim(),
    marcarSessaoPrivada,
    enviarRelatorio: (idDaSessao, opcoes) =>
      textoDoRelatorioDaSessao(infra.diretorioHome, idDaSessao, opcoes),
  }
}

type ParametrosDosControles = {
  readonly infra: InfraestruturaDaAplicacao
  readonly configuracao: ConfiguracaoDoHivecode
  readonly comandosDeBarra: RegistroDeComandosDeBarra
  readonly estado: EstadoMutavelDaMontagem
  readonly buscarHttp?: typeof fetch
}

export function criarControlesMutaveis(params: ParametrosDosControles): ControlesDaAplicacao {
  const { infra, configuracao, comandosDeBarra, estado } = params
  return {
    criarContextoDeComando: (sessaoId: string) => {
      estado.sessaoAtualId = sessaoId
      return montarContextoDeComando(infra, comandosDeBarra, () => estado.poolAtual, sessaoId)
    },
    trocarModelo: (provedorId: string, modelo?: string) => {
      if (provedorId === 'auto') {
        estado.poolAtual = criarPoolDaAplicacao(infra, configuracao, params.buscarHttp)
        return true
      }
      if (!configuracao.provedores.some((item) => item.id === provedorId)) {
        return false
      }
      estado.poolAtual = criarPoolDaAplicacao(
        infra,
        reordenarProvedoresParaModelo(configuracao, provedorId, modelo),
        params.buscarHttp,
      )
      return true
    },
    encerrar: () => {
      infra.registradorDeUso.fechar()
      infra.repositorioDeSessao.fechar()
    },
  }
}
