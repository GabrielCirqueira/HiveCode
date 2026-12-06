import { tratarRevogacaoDoDispositivo } from '@/aplicacao/conta/tratarRevogacao'
import type { PreferenciasSincronizadas } from '@/dominio/configuracao/PreferenciasDoCli'
import type { ConfiguracaoSincronizadaLocal } from '@/dominio/conta/ConfiguracaoSincronizada'
import type {
  CredencialDeDispositivo,
  PerfilDeServidor,
} from '@/dominio/conta/CredencialDeDispositivo'
import { ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
import type { ArmazemDeChavesSincronizadas } from '@/portas/conta/ArmazemDeChavesSincronizadas'
import type { ArmazemDeCredenciais } from '@/portas/conta/ArmazemDeCredenciais'
import type { ClienteDoServidorWeb } from '@/portas/conta/ClienteDoServidorWeb'
import type { Relogio } from '@/portas/sistema/Relogio'

export type ResultadoDaSincronizacao =
  | { readonly situacao: 'sem_conta' }
  | {
      readonly situacao: 'atualizada'
      readonly versao: string
      readonly quantidadeDeProvedores: number
      readonly configuracao: ConfiguracaoSincronizadaLocal
      readonly preferencias?: PreferenciasSincronizadas
    }
  | {
      readonly situacao: 'sem_mudanca'
      readonly quantidadeDeProvedores: number
      readonly configuracao?: ConfiguracaoSincronizadaLocal
    }
  | {
      readonly situacao: 'offline'
      readonly mensagem: string
      readonly configuracaoAnterior?: ConfiguracaoSincronizadaLocal
    }
  | {
      readonly situacao: 'revogado'
      readonly codigo: 'dispositivo_revogado' | 'dispositivo_expirado'
      readonly mensagem: string
    }

export class SincronizadorDeConfiguracao {
  constructor(
    private readonly armazemCredenciais: ArmazemDeCredenciais,
    private readonly armazemChaves: ArmazemDeChavesSincronizadas,
    private readonly clienteWeb: ClienteDoServidorWeb,
    private readonly relogio: Relogio,
  ) {}

  async sincronizar(perfil: PerfilDeServidor): Promise<ResultadoDaSincronizacao> {
    const credencial = this.armazemCredenciais.carregar(perfil)
    if (!credencial) {
      return { situacao: 'sem_conta' }
    }

    const anterior = this.armazemChaves.carregar(perfil)
    try {
      const resposta = await this.clienteWeb.baixarConfiguracao(
        credencial.urlServidor,
        credencial.credencial,
        anterior?.etag,
      )
      return this.processarSucesso(perfil, credencial, anterior, resposta)
    } catch (erro) {
      return this.tratarErroDeSincronizacao(perfil, erro, anterior)
    }
  }

  private processarSucesso(
    perfil: PerfilDeServidor,
    credencial: CredencialDeDispositivo,
    anterior: ConfiguracaoSincronizadaLocal | undefined,
    resposta: Awaited<ReturnType<ClienteDoServidorWeb['baixarConfiguracao']>>,
  ): ResultadoDaSincronizacao {
    const agoraUtc = this.relogio.agoraEmIsoUtc()
    this.armazemCredenciais.salvar({ ...credencial, ultimaSincronizacaoEmUtc: agoraUtc })

    if (resposta.tipo === 'sem_mudanca') {
      if (anterior) {
        const renovada: ConfiguracaoSincronizadaLocal = {
          ...anterior,
          sincronizadoEmUtc: agoraUtc,
        }
        this.armazemChaves.salvar(perfil, renovada)
        return {
          situacao: 'sem_mudanca',
          quantidadeDeProvedores: renovada.provedores.length,
          configuracao: renovada,
        }
      }
      return { situacao: 'sem_mudanca', quantidadeDeProvedores: 0 }
    }

    const nova: ConfiguracaoSincronizadaLocal = {
      versao: resposta.versao,
      ...(resposta.etag !== undefined ? { etag: resposta.etag } : {}),
      sincronizadoEmUtc: agoraUtc,
      provedores: resposta.provedores,
    }
    this.armazemChaves.salvar(perfil, nova)
    return {
      situacao: 'atualizada',
      versao: nova.versao,
      quantidadeDeProvedores: nova.provedores.length,
      configuracao: nova,
      ...(resposta.preferencias !== undefined ? { preferencias: resposta.preferencias } : {}),
    }
  }

  private tratarErroDeSincronizacao(
    perfil: PerfilDeServidor,
    erro: unknown,
    anterior: ConfiguracaoSincronizadaLocal | undefined,
  ): ResultadoDaSincronizacao {
    if (
      erro instanceof ErroDeServidorWeb &&
      (erro.codigoServidor === 'dispositivo_revogado' ||
        erro.codigoServidor === 'dispositivo_expirado')
    ) {
      const tratado = tratarRevogacaoDoDispositivo(
        perfil,
        this.armazemCredenciais,
        this.armazemChaves,
        erro.codigoServidor,
      )
      return {
        situacao: 'revogado',
        codigo: tratado.codigo,
        mensagem: tratado.mensagem,
      }
    }
    const mensagem =
      erro instanceof Error ? erro.message : 'Servidor indisponível para sincronização.'
    return {
      situacao: 'offline',
      mensagem,
      ...(anterior !== undefined ? { configuracaoAnterior: anterior } : {}),
    }
  }
}
