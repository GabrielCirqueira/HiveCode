import { resolve } from 'node:path'
import type { OpcoesDeRetomadaCli } from '@executavel/comandos/analisarArgumentosDeRetomada'
import type { AplicacaoMontada } from '@executavel/composicao/montarAplicacao'
import {
  carregarConfiguracaoDeUsuario,
  resolverSessaoPorPrefixo,
  type Sessao,
} from '@hivecode/core'

const SETE_DIAS_EM_MS = 7 * 24 * 60 * 60 * 1_000

export type ResultadoDaRetomada = {
  readonly sessao?: Sessao
  readonly aviso?: string
  readonly erro?: string
}

async function retomarMaisRecenteNoDiretorio(
  aplicacao: AplicacaoMontada,
): Promise<ResultadoDaRetomada> {
  const dir = resolve(aplicacao.diretorioDoProjeto)
  const lista = await aplicacao.sessaoAtiva.listar()
  const recente = lista.find((item) => !item.diretorio || resolve(item.diretorio) === dir)
  if (!recente) {
    return { erro: 'Nenhuma sessão anterior encontrada para este diretório.' }
  }
  const sessao = await aplicacao.sessaoAtiva.retomar(recente.id)
  return sessao ? { sessao } : { erro: 'Não foi possível carregar a sessão selecionada.' }
}

async function confirmarDiretorioDiferente(
  sessao: Sessao,
  dirAtual: string,
  perguntar?: (pergunta: string) => Promise<string | null>,
): Promise<ResultadoDaRetomada> {
  if (!sessao.diretorio || resolve(sessao.diretorio) === dirAtual) {
    return { sessao }
  }
  if (perguntar) {
    const resp = await perguntar(
      `Esta sessão foi criada em "${sessao.diretorio}". Continuar mesmo assim? (s/N) `,
    )
    const ok = (resp ?? '').trim().toLowerCase()
    if (ok !== 's' && ok !== 'sim' && ok !== 'y') {
      return {}
    }
  }
  return { sessao, aviso: `Aviso: sessão criada em outro diretório (${sessao.diretorio}).` }
}

async function retomarPorIdentificador(
  aplicacao: AplicacaoMontada,
  termo: string,
  perguntar?: (pergunta: string) => Promise<string | null>,
): Promise<ResultadoDaRetomada> {
  const resolucao = resolverSessaoPorPrefixo(await aplicacao.sessaoAtiva.listar(), termo)
  if (resolucao.tipo === 'nao_encontrada') {
    return { erro: `Sessão "${termo}" não encontrada.` }
  }
  if (resolucao.tipo === 'ambigua') {
    return {
      erro: `Prefixo "${termo}" ambíguo: ${resolucao.candidatas.map((c) => c.id).join(', ')}`,
    }
  }
  const sessao = await aplicacao.sessaoAtiva.retomar(resolucao.resumo.id)
  if (!sessao) {
    return { erro: `Sessão "${termo}" não encontrada.` }
  }
  return await confirmarDiretorioDiferente(sessao, resolve(aplicacao.diretorioDoProjeto), perguntar)
}

async function sugerirRetomadaRecente(
  aplicacao: AplicacaoMontada,
  perguntar?: (pergunta: string) => Promise<string | null>,
  agoraEmMs: number = Date.now(),
): Promise<ResultadoDaRetomada> {
  const config = carregarConfiguracaoDeUsuario(aplicacao.diretorioHome)
  if (!config.perguntarRetomarSessao || !perguntar) {
    return {}
  }
  const dir = resolve(aplicacao.diretorioDoProjeto)
  const lista = await aplicacao.sessaoAtiva.listar()
  const recente = lista.find((item) => {
    if (item.diretorio && resolve(item.diretorio) !== dir) {
      return false
    }
    const idade = agoraEmMs - Date.parse(item.atualizadaEmUtc)
    return Number.isFinite(idade) && idade >= 0 && idade <= SETE_DIAS_EM_MS
  })
  if (!recente) {
    return {}
  }
  const resposta = await perguntar(`Continuar a última conversa "${recente.titulo}"? (S/n) `)
  const norm = (resposta ?? '').trim().toLowerCase()
  if (norm === 'n' || norm === 'nao' || norm === 'não') {
    return {}
  }
  const sessao = await aplicacao.sessaoAtiva.retomar(recente.id)
  return sessao ? { sessao } : {}
}

export async function resolverRetomadaInicial(
  aplicacao: AplicacaoMontada,
  opcoes: OpcoesDeRetomadaCli,
  perguntar?: (pergunta: string) => Promise<string | null>,
): Promise<ResultadoDaRetomada> {
  if (opcoes.retomarTermo !== undefined) {
    return await retomarPorIdentificador(aplicacao, opcoes.retomarTermo, perguntar)
  }
  if (opcoes.continuarMaisRecente) {
    return await retomarMaisRecenteNoDiretorio(aplicacao)
  }
  return await sugerirRetomadaRecente(aplicacao, perguntar)
}
