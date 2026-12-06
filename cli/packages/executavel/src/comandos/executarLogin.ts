import { hostname } from 'node:os'
import { createInterface } from 'node:readline/promises'
import {
  ArmazemDeCredenciaisEmArquivo,
  ClienteDoServidorHttp,
  carregarConfiguracaoDeUsuario,
  type PerfilDeServidor,
  RelogioDoSistema,
  resolverUrlPadraoDoPerfil,
  ServicoDeContaDoCli,
  salvarConfiguracaoDeUsuario,
  VERSAO_DO_HIVECODE,
} from '@hivecode/core'

export type OpcoesDeLogin = {
  readonly token?: string
  readonly url?: string
  readonly perfil?: PerfilDeServidor
  readonly nome?: string
  readonly diretorioHome?: string
  readonly buscarHttp?: typeof fetch
  readonly lerLinha?: (prompt: string) => Promise<string | null>
}

export type ResultadoDeComandoSimples = {
  readonly codigoDeSaida: number
  readonly saida: string
}

async function lerLinhaPadrao(prompt: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  try {
    return (await rl.question(prompt)).trim()
  } finally {
    rl.close()
  }
}

function resolverPerfil(opcoes: OpcoesDeLogin): PerfilDeServidor {
  if (opcoes.perfil) {
    return opcoes.perfil
  }
  if (opcoes.url?.includes('localhost') || opcoes.url?.includes('127.0.0.1')) {
    return 'local'
  }
  return 'producao'
}

async function obterTokenInformado(opcoes: OpcoesDeLogin): Promise<string> {
  if (opcoes.token && opcoes.token.trim().length > 0) {
    return opcoes.token.trim()
  }
  const ler = opcoes.lerLinha ?? lerLinhaPadrao
  const resposta = await ler('Cole o token de vinculação (HIVE-XXXX-XXXX) ou Enter para cancelar: ')
  return (resposta ?? '').trim()
}

async function perguntarSincronizacao(opcoes: OpcoesDeLogin): Promise<void> {
  const atual = carregarConfiguracaoDeUsuario(opcoes.diretorioHome)
  if (atual.sincronizarSessoes !== undefined) {
    return
  }
  if (!opcoes.lerLinha && !process.stdin.isTTY) {
    salvarConfiguracaoDeUsuario({ sincronizarSessoes: true }, opcoes.diretorioHome)
    return
  }
  const ler = opcoes.lerLinha ?? lerLinhaPadrao
  const resposta = (await ler('Enviar as sessões para a web? (S/n): ')) ?? ''
  salvarConfiguracaoDeUsuario(
    { sincronizarSessoes: resposta.trim().toLowerCase() !== 'n' },
    opcoes.diretorioHome,
  )
}

export async function executarLogin(
  opcoes: OpcoesDeLogin = {},
): Promise<ResultadoDeComandoSimples> {
  const perfil = resolverPerfil(opcoes)
  const urlServidor = opcoes.url ?? resolverUrlPadraoDoPerfil(perfil, process.env.HIVECODE_URL)
  const token = await obterTokenInformado(opcoes)

  if (token.length === 0) {
    return {
      codigoDeSaida: 1,
      saida:
        'Login cancelado. O Hivecode só inicia com uma conta da web vinculada. Gere o token em Dispositivos.\n',
    }
  }

  const armazem = new ArmazemDeCredenciaisEmArquivo(opcoes.diretorioHome)
  const cliente = new ClienteDoServidorHttp({
    versaoDoCli: VERSAO_DO_HIVECODE,
    ...(opcoes.buscarHttp ? { buscarHttp: opcoes.buscarHttp } : {}),
  })
  const servico = new ServicoDeContaDoCli(armazem, cliente, new RelogioDoSistema())

  try {
    const credencial = await servico.vincular({
      perfil,
      urlServidor,
      token,
      nomeDispositivo: opcoes.nome ?? hostname(),
      sistema: process.platform,
      versaoDoCli: VERSAO_DO_HIVECODE,
    })
    salvarConfiguracaoDeUsuario({ perfilWeb: perfil }, opcoes.diretorioHome)
    await perguntarSincronizacao(opcoes)
    return {
      codigoDeSaida: 0,
      saida: [
        `✓ Dispositivo "${credencial.nomeDispositivo}" vinculado com sucesso!`,
        `  Conta: ${credencial.email}`,
        `  Perfil: ${credencial.perfil} (${credencial.urlServidor})`,
        '  Próximo passo: execute "hivecode sincronizar" para trazer suas chaves.',
        '',
      ].join('\n'),
    }
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Falha ao vincular dispositivo.'
    return { codigoDeSaida: 1, saida: `✗ ${mensagem}\n` }
  }
}
