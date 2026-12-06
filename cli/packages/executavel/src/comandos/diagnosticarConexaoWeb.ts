import { homedir } from 'node:os'
import {
  formatarRelatorioWeb,
  type ItemDeVerificacaoWeb,
  testarProvedorSincronizado,
  verificarCompatibilidade,
  verificarRelogio,
  verificarTls,
} from '@executavel/comandos/verificacoesDoctorWeb'
import {
  ArmazemDeChavesSincronizadasEmArquivo,
  ArmazemDeCredenciaisEmArquivo,
  ClienteDoServidorHttp,
  carregarConfiguracaoDeUsuario,
  ErroDeServidorWeb,
  type PerfilDeServidor,
  RelogioDoSistema,
  resolverUrlPadraoDoPerfil,
  tratarRevogacaoDoDispositivo,
  VERSAO_DO_HIVECODE,
} from '@hivecode/core'

export type OpcoesDoctorWeb = {
  readonly perfil?: PerfilDeServidor
  readonly diretorioHome?: string
  readonly buscarHttp?: typeof fetch
  readonly agoraEmMs?: number
}

async function verificarServidorESaude(
  url: string,
  cliente: ClienteDoServidorHttp,
  agoraEmMs: number,
): Promise<readonly ItemDeVerificacaoWeb[]> {
  try {
    const saude = await cliente.consultarSaude(url)
    return [
      { ok: true, titulo: 'Servidor alcançável', detalhe: `HTTP 200 em ${url}/api/v1/saude.` },
      verificarCompatibilidade(saude),
      verificarRelogio(saude, agoraEmMs),
    ]
  } catch (erro) {
    return [
      {
        ok: false,
        titulo: 'Servidor alcançável',
        detalhe: erro instanceof Error ? erro.message : 'Servidor indisponível.',
        correcao: `Confira se o servidor está no ar em ${url} ou ajuste com "hivecode login --url <URL>".`,
      },
    ]
  }
}

async function verificarCredencial(
  perfil: PerfilDeServidor,
  cliente: ClienteDoServidorHttp,
  armazemCred: ArmazemDeCredenciaisEmArquivo,
  armazemChaves: ArmazemDeChavesSincronizadasEmArquivo,
): Promise<ItemDeVerificacaoWeb> {
  try {
    const cred = armazemCred.carregar(perfil)
    if (!cred) {
      return {
        ok: false,
        titulo: 'Credencial do dispositivo',
        detalhe: `Nenhuma credencial encontrada para o perfil "${perfil}".`,
        correcao: `Execute "hivecode login --perfil ${perfil}" usando um token gerado em /app/dispositivos.`,
      }
    }
    const info = await cliente.consultarDispositivoAtual(cred.urlServidor, cred.credencial)
    return {
      ok: true,
      titulo: 'Credencial do dispositivo',
      detalhe: `Autenticado como ${info.email} (${info.nomeDispositivo}).`,
    }
  } catch (erro) {
    return mapearErroDeCredencial(perfil, erro, armazemCred, armazemChaves)
  }
}

function mapearErroDeCredencial(
  perfil: PerfilDeServidor,
  erro: unknown,
  armazemCred: ArmazemDeCredenciaisEmArquivo,
  armazemChaves: ArmazemDeChavesSincronizadasEmArquivo,
): ItemDeVerificacaoWeb {
  if (
    erro instanceof ErroDeServidorWeb &&
    (erro.codigoServidor === 'dispositivo_revogado' ||
      erro.codigoServidor === 'dispositivo_expirado')
  ) {
    const msg = tratarRevogacaoDoDispositivo(
      perfil,
      armazemCred,
      armazemChaves,
      erro.codigoServidor,
    ).mensagem
    return {
      ok: false,
      titulo: 'Credencial do dispositivo',
      detalhe: msg,
      correcao: `Execute "hivecode login --perfil ${perfil}" para gerar nova credencial.`,
    }
  }
  return {
    ok: false,
    titulo: 'Credencial do dispositivo',
    detalhe: erro instanceof Error ? erro.message : 'Falha ao validar credencial.',
    correcao: 'Verifique as permissões (chmod 600) ou refaça o vínculo com "hivecode login".',
  }
}

async function verificarChavesSincronizadas(
  perfil: PerfilDeServidor,
  armazemChaves: ArmazemDeChavesSincronizadasEmArquivo,
  buscarHttp: typeof fetch,
): Promise<readonly ItemDeVerificacaoWeb[]> {
  try {
    const sincronizadas = armazemChaves.carregar(perfil)?.provedores ?? []
    if (sincronizadas.length === 0) {
      return [
        {
          ok: true,
          titulo: 'Chaves sincronizadas',
          detalhe: 'Nenhuma chave sincronizada localmente ainda (rode "hivecode sincronizar").',
        },
      ]
    }
    const itens: ItemDeVerificacaoWeb[] = []
    for (const provedor of sincronizadas) {
      itens.push(await testarProvedorSincronizado(provedor, buscarHttp))
    }
    return itens
  } catch (erro) {
    return [
      {
        ok: false,
        titulo: 'Chaves sincronizadas',
        detalhe: erro instanceof Error ? erro.message : 'Erro ao ler chaves sincronizadas.',
        correcao: 'Corrija as permissões do arquivo com chmod 600 e rode "hivecode sincronizar".',
      },
    ]
  }
}

function resolverUrlSalva(
  perfil: PerfilDeServidor,
  armazemCred: ArmazemDeCredenciaisEmArquivo,
): string {
  try {
    return (
      armazemCred.carregar(perfil)?.urlServidor ??
      resolverUrlPadraoDoPerfil(perfil, process.env.HIVECODE_URL)
    )
  } catch {
    return resolverUrlPadraoDoPerfil(perfil, process.env.HIVECODE_URL)
  }
}

export async function diagnosticarConexaoWeb(
  opcoes: OpcoesDoctorWeb = {},
): Promise<{ readonly codigoDeSaida: number; readonly saida: string }> {
  const home = opcoes.diretorioHome ?? homedir()
  const perfil = opcoes.perfil ?? carregarConfiguracaoDeUsuario(home).perfilWeb ?? 'producao'
  const armazemCred = new ArmazemDeCredenciaisEmArquivo(home)
  const armazemChaves = new ArmazemDeChavesSincronizadasEmArquivo(home)
  const url = resolverUrlSalva(perfil, armazemCred)
  const buscarHttp = opcoes.buscarHttp ?? fetch
  const cliente = new ClienteDoServidorHttp({ versaoDoCli: VERSAO_DO_HIVECODE, buscarHttp })
  const agoraEmMs = opcoes.agoraEmMs ?? new RelogioDoSistema().agoraEmMilissegundos()

  const itens: ItemDeVerificacaoWeb[] = [
    verificarTls(perfil, url),
    ...(await verificarServidorESaude(url, cliente, agoraEmMs)),
    await verificarCredencial(perfil, cliente, armazemCred, armazemChaves),
    ...(await verificarChavesSincronizadas(perfil, armazemChaves, buscarHttp)),
  ]
  return formatarRelatorioWeb(perfil, url, itens)
}
