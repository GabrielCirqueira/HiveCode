import { homedir } from 'node:os'
import { aplicarAtualizacoesEmProvidersJson } from '@executavel/comandos/atualizarCatalogoDeModelos'
import { diagnosticarConexaoWeb } from '@executavel/comandos/diagnosticarConexaoWeb'
import {
  type ContextoDeDiagnostico,
  diagnosticarProvedorOnline,
} from '@executavel/comandos/diagnosticarProvedorOnline'
import {
  criarLinhaLocalDoDoctor,
  formatarTabelaDoDoctor,
  type LinhaDeDiagnostico,
  montarRodapeDoDoctor,
} from '@executavel/comandos/formatarTabelaDoDoctor'
import { mesclarConfiguracaoComWeb } from '@executavel/composicao/mesclarConfiguracaoComWeb'
import { resolverCaminhoDeProvedores } from '@executavel/composicao/resolverCaminhoDeProvedores'
import {
  type ConfiguracaoDeProvedor,
  type ConfiguracaoDoHivecode,
  carregarCapacidadesDeArquivo,
  FonteDeConfiguracaoEmArquivo,
  LeitorDeChavesDeAmbiente,
  obterCaminhoPadraoDeCapacidades,
  salvarCapacidadesEmArquivo,
} from '@hivecode/core'

export type OpcoesDoDoctor = {
  readonly diretorioDoProjeto?: string
  readonly diretorioHome?: string
  readonly caminhoProviders?: string
  readonly offline?: boolean
  readonly ferramentas?: boolean
  readonly atualizar?: boolean
  readonly aplicar?: boolean
  readonly web?: boolean
  readonly perfil?: 'local' | 'producao'
  readonly provedorFiltro?: string
  readonly buscarHttp?: typeof fetch
}

export type ResultadoDoDoctor = {
  readonly codigoDeSaida: number
  readonly saida: string
}

async function diagnosticarProvedor(
  provedor: ConfiguracaoDeProvedor,
  contexto: ContextoDeDiagnostico,
): Promise<LinhaDeDiagnostico> {
  if (!provedor.ligado) {
    return criarLinhaLocalDoDoctor(provedor, 'desligado')
  }
  const chave = contexto.leitor.obterChave(provedor.variavelDaChave)
  if (!chave) {
    return criarLinhaLocalDoDoctor(provedor, 'sem_chave')
  }
  if (contexto.offline) {
    return criarLinhaLocalDoDoctor(provedor, 'offline')
  }
  return await diagnosticarProvedorOnline(provedor, chave, contexto)
}

async function carregarConfiguracaoSegura(
  caminhoProviders: string,
): Promise<{ readonly configuracao?: ConfiguracaoDoHivecode; readonly erro?: string }> {
  try {
    return { configuracao: await new FonteDeConfiguracaoEmArquivo(caminhoProviders).carregar() }
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'erro desconhecido na configuração'
    return {
      erro: `${mensagem} Crie ou corrija providers.json e rode hivecode doctor novamente.`,
    }
  }
}

function persistirResultadosDoDoctor(
  opcoes: OpcoesDoDoctor,
  caminhoProviders: string,
  caminhoCap: string,
  contexto: ContextoDeDiagnostico,
): readonly string[] {
  const linhas: string[] = []
  if (opcoes.ferramentas) {
    salvarCapacidadesEmArquivo(caminhoCap, { provedores: contexto.capacidades })
    linhas.push(`Capacidades salvas em: ${caminhoCap}`)
  }
  if (opcoes.atualizar && opcoes.aplicar) {
    const aplicou = aplicarAtualizacoesEmProvidersJson(caminhoProviders, contexto.substituicoes)
    linhas.push(
      aplicou
        ? `Modelos aplicados em ${caminhoProviders} (backup em ${caminhoProviders}.bak).`
        : 'Nenhuma atualização de modelo necessária.',
    )
  }
  return linhas
}

function selecionarAlvos(
  provedores: readonly ConfiguracaoDeProvedor[],
  filtro?: string,
): readonly ConfiguracaoDeProvedor[] {
  return filtro ? provedores.filter((p) => p.id === filtro) : provedores
}

async function executarDiagnosticos(
  alvos: readonly ConfiguracaoDeProvedor[],
  contexto: ContextoDeDiagnostico,
): Promise<readonly LinhaDeDiagnostico[]> {
  const resultados: LinhaDeDiagnostico[] = []
  for (const provedor of alvos) {
    resultados.push(await diagnosticarProvedor(provedor, contexto))
  }
  return resultados
}

function criarContextoDeDiagnostico(
  opcoes: OpcoesDoDoctor,
  diretorioDoProjeto: string,
  diretorioHome: string,
  caminhoCap: string,
): ContextoDeDiagnostico {
  return {
    leitor: LeitorDeChavesDeAmbiente.carregar({ diretorioDoProjeto, diretorioHome }),
    offline: opcoes.offline ?? false,
    ferramentas: opcoes.ferramentas ?? false,
    atualizar: opcoes.atualizar ?? false,
    buscarHttp: opcoes.buscarHttp ?? fetch,
    capacidades: { ...carregarCapacidadesDeArquivo(caminhoCap).provedores },
    substituicoes: {},
  }
}

async function executarDoctorLocal(opcoes: OpcoesDoDoctor): Promise<ResultadoDoDoctor> {
  const inicio = performance.now()
  const diretorioDoProjeto = opcoes.diretorioDoProjeto ?? process.cwd()
  const diretorioHome = opcoes.diretorioHome ?? homedir()
  const caminhoProviders = resolverCaminhoDeProvedores({
    diretorioDoProjeto,
    diretorioHome,
    ...(opcoes.caminhoProviders !== undefined ? { caminhoExplicito: opcoes.caminhoProviders } : {}),
  })
  const linhas: string[] = ['Hivecode Doctor', `Configuração: ${caminhoProviders}`]
  const carga = await carregarConfiguracaoSegura(caminhoProviders)
  if (!carga.configuracao) {
    linhas.push(`Erro na configuração: ${carga.erro ?? 'erro desconhecido'}`)
    return { codigoDeSaida: 1, saida: `${linhas.join('\n')}\n` }
  }
  const caminhoCap = obterCaminhoPadraoDeCapacidades(diretorioHome)
  const contexto = criarContextoDeDiagnostico(opcoes, diretorioDoProjeto, diretorioHome, caminhoCap)
  const configuracaoFinal = await mesclarConfiguracaoComWeb({
    diretorioHome,
    configuracaoLocal: carga.configuracao,
    leitorDeChaves: contexto.leitor,
    tentarSincronizarOnline: false,
  })
  const alvos = selecionarAlvos(configuracaoFinal.provedores, opcoes.provedorFiltro)
  if (opcoes.ferramentas) {
    const ligados = alvos.filter((p) => p.ligado).length
    linhas.push(
      `Aviso de cota: serão feitas ~${ligados * 3} requisição(ões) para testar ferramentas e streaming.`,
    )
  }
  const resultados = await executarDiagnosticos(alvos, contexto)
  linhas.push(...persistirResultadosDoDoctor(opcoes, caminhoProviders, caminhoCap, contexto))
  linhas.push(`Provedores (${alvos.length}):`, ...formatarTabelaDoDoctor(resultados))
  const exigeTodosOk = Boolean(opcoes.ferramentas || opcoes.atualizar)
  const rodape = montarRodapeDoDoctor(
    resultados,
    exigeTodosOk,
    diretorioHome,
    Math.round(performance.now() - inicio),
  )
  linhas.push(...rodape.linhas)
  return { codigoDeSaida: rodape.codigoDeSaida, saida: `${linhas.join('\n')}\n` }
}

export async function executarDoctor(opcoes: OpcoesDoDoctor = {}): Promise<ResultadoDoDoctor> {
  if (opcoes.web) {
    return await diagnosticarConexaoWeb({
      ...(opcoes.perfil !== undefined ? { perfil: opcoes.perfil } : {}),
      ...(opcoes.diretorioHome !== undefined ? { diretorioHome: opcoes.diretorioHome } : {}),
      ...(opcoes.buscarHttp !== undefined ? { buscarHttp: opcoes.buscarHttp } : {}),
    })
  }
  return await executarDoctorLocal(opcoes)
}
