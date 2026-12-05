import { criarGestorDeAbas, obterAbaInicial } from '@executavel/abas/GestorDeAbas'
import { executarEntradaDaAba } from '@executavel/comandos/mapearAcaoDaAba'
import { carregarAtalhosPersonalizados } from '@executavel/composicao/carregarAtalhosPersonalizados'
import type { PonteDeAprovacao } from '@executavel/composicao/criarPonteDeAprovacao'
import type { AplicacaoMontada } from '@executavel/composicao/montarAplicacao'
import { criarSugestorDeArquivosDoProjeto } from '@executavel/composicao/sugerirArquivosDoProjeto'
import { carregarConfiguracaoDeUsuario } from '@hivecode/core'
import { iniciarTui, type OpcoesParaIniciarTui } from '@hivecode/tui'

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

function criarFonteDoPainel(aplicacao: AplicacaoMontada, obterSessaoId: () => string) {
  return {
    obterEstadosDosProvedores: () =>
      aplicacao.criarContextoDeComando(obterSessaoId()).listarEstadosDosProvedores(),
    obterResumoDeUso: () => aplicacao.criarContextoDeComando(obterSessaoId()).resumirUso(),
  }
}

export async function executarModoTui(
  aplicacao: AplicacaoMontada,
  iniciador?: (opcoes: OpcoesParaIniciarTui) => Promise<void>,
  ponteDeAprovacao?: PonteDeAprovacao,
): Promise<number> {
  const iniciar = iniciador ?? iniciarTui
  const provedorInicial = obterProvedorInicial(aplicacao)
  const gestor = criarGestorDeAbas(aplicacao)
  const inicial = obterAbaInicial(gestor)
  let abaAtivaId = inicial.id
  const atalhosPersonalizados = carregarAtalhosPersonalizados(
    aplicacao.diretorioDoProjeto,
    aplicacao.diretorioHome,
  )
  const configuracaoUsuario = carregarConfiguracaoDeUsuario(aplicacao.diretorioHome)
  await iniciar({
    barramento: aplicacao.barramento,
    ambiente: process.env,
    provedorInicial: provedorInicial.id,
    modeloInicial: provedorInicial.modelo,
    tituloInicialDaSessao: inicial.titulo,
    abaInicialId: inicial.id,
    modoDeFerramentasInicial: configuracaoUsuario.modoDeFerramentas,
    comandos: aplicacao.comandosDeBarra.listar(),
    sugerirArquivos: criarSugestorDeArquivosDoProjeto(aplicacao.sistemaDeArquivos),
    fonteDoPainel: criarFonteDoPainel(aplicacao, () => gestor.obter(abaAtivaId).sessao.id),
    ...(ponteDeAprovacao !== undefined ? { ponteDeAprovacao } : {}),
    ...(atalhosPersonalizados !== undefined ? { atalhosPersonalizados } : {}),
    ...(process.stdout.columns ? { larguraInicial: process.stdout.columns } : {}),
    ...(process.stdout.rows ? { alturaInicial: process.stdout.rows } : {}),
    aoCriarAbaBackend: () => gestor.criar(),
    aoEnviarEntrada: async (abaId, entrada, sinal) => {
      abaAtivaId = abaId
      return await executarEntradaDaAba(entrada, sinal, { aplicacao, gestor, abaId })
    },
  })
  return 0
}
