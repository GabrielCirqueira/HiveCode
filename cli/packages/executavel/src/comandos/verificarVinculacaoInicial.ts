import { executarLogin } from '@executavel/comandos/executarLogin'
import {
  ArmazemDeCredenciaisEmArquivo,
  carregarConfiguracaoDeUsuario,
  type PerfilDeServidor,
} from '@hivecode/core'

export type ResultadoDaVinculacaoInicial = {
  readonly permitirContinuar: boolean
  readonly mensagem?: string
}

export type OpcoesDeVinculacaoInicial = {
  readonly diretorioHome?: string
  readonly possuiProvedoresLocais: boolean
  readonly lerLinha: (prompt: string) => Promise<string | null>
  readonly buscarHttp?: typeof fetch
}

function tentarCarregarCredencial(
  perfil: PerfilDeServidor,
  exigirConta: boolean,
  diretorioHome?: string,
): { readonly jaVinculado: boolean; readonly erro?: ResultadoDaVinculacaoInicial } {
  const armazem = new ArmazemDeCredenciaisEmArquivo(diretorioHome)
  try {
    return { jaVinculado: Boolean(armazem.carregar(perfil)) }
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Credencial inválida.'
    return { jaVinculado: false, erro: { permitirContinuar: !exigirConta, mensagem } }
  }
}

async function processarTokenInicial(
  token: string,
  perfil: PerfilDeServidor,
  exigirConta: boolean,
  opcoes: OpcoesDeVinculacaoInicial,
): Promise<ResultadoDaVinculacaoInicial> {
  if (token.length === 0) {
    return exigirConta
      ? {
          permitirContinuar: false,
          mensagem:
            'Este ambiente exige uma conta vinculada (exigirConta: true). Execute "hivecode login".',
        }
      : { permitirContinuar: true }
  }
  const resultado = await executarLogin({
    token,
    perfil,
    ...(opcoes.diretorioHome !== undefined ? { diretorioHome: opcoes.diretorioHome } : {}),
    ...(opcoes.buscarHttp ? { buscarHttp: opcoes.buscarHttp } : {}),
  })
  return {
    permitirContinuar: resultado.codigoDeSaida === 0 || !exigirConta,
    mensagem: resultado.saida.trim(),
  }
}

export async function verificarVinculacaoInicial(
  opcoes: OpcoesDeVinculacaoInicial,
): Promise<ResultadoDaVinculacaoInicial> {
  const cfg = carregarConfiguracaoDeUsuario(opcoes.diretorioHome)
  const perfil = cfg.perfilWeb ?? 'producao'
  const exigirConta = cfg.exigirConta === true
  const estado = tentarCarregarCredencial(perfil, exigirConta, opcoes.diretorioHome)

  if (estado.erro) {
    return estado.erro
  }
  if (estado.jaVinculado || (!exigirConta && opcoes.possuiProvedoresLocais)) {
    return { permitirContinuar: true }
  }

  const resposta = await opcoes.lerLinha(
    'Cole o token de vinculação ou Enter para continuar sem conta: ',
  )
  return await processarTokenInicial((resposta ?? '').trim(), perfil, exigirConta, opcoes)
}
