import { homedir } from 'node:os'
import { resolverCaminhoDeProvedores } from '@executavel/composicao/resolverCaminhoDeProvedores'
import {
  type ConfiguracaoDeProvedor,
  FonteDeConfiguracaoEmArquivo,
  LeitorDeChavesDeAmbiente,
  obterCaminhoPadraoDoBancoDeSessoes,
  obterDiretorioPadraoDeLogs,
} from '@hivecode/core'

const TEMPO_LIMITE_CONEXAO_MS = 5_000

export type OpcoesDoDoctor = {
  readonly diretorioDoProjeto?: string
  readonly diretorioHome?: string
  readonly caminhoProviders?: string
  readonly offline?: boolean
  readonly buscarHttp?: typeof fetch
}

export type ResultadoDoDoctor = {
  readonly codigoDeSaida: number
  readonly saida: string
}

async function testarConexaoProvedor(
  provedor: ConfiguracaoDeProvedor,
  chave: string,
  buscarHttp: typeof fetch,
): Promise<string> {
  const controlador = new AbortController()
  const temporizador = setTimeout(() => controlador.abort(), TEMPO_LIMITE_CONEXAO_MS)
  try {
    const resposta = await buscarHttp(`${provedor.urlBase}/models`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${chave}` },
      signal: controlador.signal,
    })
    if (resposta.ok) {
      return 'conexão OK'
    }
    if (resposta.status === 401 || resposta.status === 403) {
      return `chave recusada (HTTP ${resposta.status})`
    }
    return `HTTP ${resposta.status}`
  } catch {
    return 'falha de rede ou timeout'
  } finally {
    clearTimeout(temporizador)
  }
}

async function diagnosticarProvedor(
  provedor: ConfiguracaoDeProvedor,
  leitorDeChaves: LeitorDeChavesDeAmbiente,
  offline: boolean,
  buscarHttp: typeof fetch,
): Promise<{ readonly linha: string; readonly pronto: boolean }> {
  if (!provedor.ligado) {
    return {
      linha: `  [desligado] ${provedor.id} (${provedor.modelo}) — privacidade: ${provedor.privacidade}`,
      pronto: false,
    }
  }
  const chave = leitorDeChaves.obterChave(provedor.variavelDaChave)
  if (!chave) {
    return {
      linha: `  [sem chave] ${provedor.id} — defina ${provedor.variavelDaChave} no .env`,
      pronto: false,
    }
  }
  if (offline) {
    return {
      linha: `  [ok]        ${provedor.id} (${provedor.modelo}) — chave configurada`,
      pronto: true,
    }
  }
  const statusRede = await testarConexaoProvedor(provedor, chave, buscarHttp)
  return {
    linha: `  [ok]        ${provedor.id} (${provedor.modelo}) — chave configurada (${statusRede})`,
    pronto: true,
  }
}

async function diagnosticarConfiguracao(
  caminhoProviders: string,
  diretorioDoProjeto: string,
  diretorioHome: string,
  opcoes: OpcoesDoDoctor,
): Promise<{
  readonly linhas: readonly string[]
  readonly prontos: number
  readonly erro?: string
}> {
  try {
    const configuracao = await new FonteDeConfiguracaoEmArquivo(caminhoProviders).carregar()
    const leitor = LeitorDeChavesDeAmbiente.carregar({ diretorioDoProjeto, diretorioHome })
    const linhas: string[] = [`Provedores (${configuracao.provedores.length}):`]
    let prontos = 0
    for (const provedor of configuracao.provedores) {
      const resultado = await diagnosticarProvedor(
        provedor,
        leitor,
        opcoes.offline ?? false,
        opcoes.buscarHttp ?? fetch,
      )
      linhas.push(resultado.linha)
      if (resultado.pronto) {
        prontos += 1
      }
    }
    return { linhas, prontos }
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'erro desconhecido na configuração'
    return { linhas: [], prontos: 0, erro: mensagem }
  }
}

export async function executarDoctor(opcoes: OpcoesDoDoctor = {}): Promise<ResultadoDoDoctor> {
  const diretorioDoProjeto = opcoes.diretorioDoProjeto ?? process.cwd()
  const diretorioHome = opcoes.diretorioHome ?? homedir()
  const caminhoProviders = resolverCaminhoDeProvedores({
    diretorioDoProjeto,
    diretorioHome,
    ...(opcoes.caminhoProviders !== undefined ? { caminhoExplicito: opcoes.caminhoProviders } : {}),
  })
  const linhas: string[] = ['Hivecode Doctor', `Configuração: ${caminhoProviders}`]
  const diagnostico = await diagnosticarConfiguracao(
    caminhoProviders,
    diretorioDoProjeto,
    diretorioHome,
    opcoes,
  )
  if (diagnostico.erro !== undefined) {
    linhas.push(`Erro na configuração: ${diagnostico.erro}`)
    return { codigoDeSaida: 1, saida: `${linhas.join('\n')}\n` }
  }
  linhas.push(...diagnostico.linhas)
  linhas.push(`Sessões: ${obterCaminhoPadraoDoBancoDeSessoes(diretorioHome)}`)
  linhas.push(`Logs: ${obterDiretorioPadraoDeLogs(diretorioHome)}`)
  if (diagnostico.prontos === 0) {
    linhas.push('Status: nenhum provedor ligado possui chave configurada no .env.')
    return { codigoDeSaida: 1, saida: `${linhas.join('\n')}\n` }
  }
  linhas.push(`Status: pronto (${diagnostico.prontos} provedor(es) utilizável(is)).`)
  return { codigoDeSaida: 0, saida: `${linhas.join('\n')}\n` }
}
