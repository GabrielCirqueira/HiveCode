import { executarLogin } from '@executavel/comandos/executarLogin'
import { perfilWebEfetivo, resolverUrlDaWeb } from '@executavel/comandos/urlPublicaDaWeb'
import { ArmazemDeCredenciaisEmArquivo, type PerfilDeServidor } from '@hivecode/core'

export type ResultadoDaVinculacaoInicial = {
  readonly permitirContinuar: boolean
  readonly mensagem?: string
}

export type OpcoesDeVinculacaoInicial = {
  readonly diretorioHome?: string
  readonly lerLinha: (prompt: string) => Promise<string | null>
  readonly buscarHttp?: typeof fetch
}

const MENSAGEM_SEM_CONTA =
  'O Hivecode só inicia com uma conta da web vinculada. Gere o token em Dispositivos e execute "hivecode login".'

function carregarVinculo(
  perfil: PerfilDeServidor,
  diretorioHome?: string,
): ResultadoDaVinculacaoInicial | null {
  try {
    const credencial = new ArmazemDeCredenciaisEmArquivo(diretorioHome).carregar(perfil)
    return credencial ? { permitirContinuar: true } : null
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Credencial inválida.'
    return { permitirContinuar: false, mensagem }
  }
}

async function vincularComToken(
  token: string,
  perfil: PerfilDeServidor,
  opcoes: OpcoesDeVinculacaoInicial,
): Promise<ResultadoDaVinculacaoInicial> {
  if (token.length === 0) {
    return { permitirContinuar: false, mensagem: MENSAGEM_SEM_CONTA }
  }
  const resultado = await executarLogin({
    token,
    perfil,
    url: resolverUrlDaWeb(),
    ...(opcoes.diretorioHome !== undefined ? { diretorioHome: opcoes.diretorioHome } : {}),
    ...(opcoes.buscarHttp ? { buscarHttp: opcoes.buscarHttp } : {}),
    lerLinha: opcoes.lerLinha,
  })
  return {
    permitirContinuar: resultado.codigoDeSaida === 0,
    mensagem: resultado.saida.trim(),
  }
}

export async function exigirVinculoDaSessao(
  diretorioHome: string | undefined,
  lerLinha: (prompt: string) => Promise<string | null>,
  escrever: (texto: string) => void,
): Promise<boolean> {
  const inicio = await verificarVinculacaoInicial({
    ...(diretorioHome !== undefined ? { diretorioHome } : {}),
    lerLinha,
  })
  if (inicio.mensagem) {
    escrever(`${inicio.mensagem}\n`)
  }
  return inicio.permitirContinuar
}

export async function verificarVinculacaoInicial(
  opcoes: OpcoesDeVinculacaoInicial,
): Promise<ResultadoDaVinculacaoInicial> {
  const perfil = perfilWebEfetivo(opcoes.diretorioHome)
  const existente = carregarVinculo(perfil, opcoes.diretorioHome)
  if (existente) {
    return existente
  }
  const resposta = await opcoes.lerLinha('Cole o token de vinculação (HIVE-XXXX-XXXX): ')
  return await vincularComToken((resposta ?? '').trim(), perfil, opcoes)
}
