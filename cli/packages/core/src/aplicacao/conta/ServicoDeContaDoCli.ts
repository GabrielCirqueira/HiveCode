import { tratarRevogacaoDoDispositivo } from '@/aplicacao/conta/tratarRevogacao'
import {
  type CredencialDeDispositivo,
  normalizarTokenDeVinculacao,
  type PerfilDeServidor,
  validarFormatoTokenDeVinculacao,
  validarUrlParaPerfil,
} from '@/dominio/conta/CredencialDeDispositivo'
import { ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
import type { ArmazemDeChavesSincronizadas } from '@/portas/conta/ArmazemDeChavesSincronizadas'
import type { ArmazemDeCredenciais } from '@/portas/conta/ArmazemDeCredenciais'
import type { ClienteDoServidorWeb } from '@/portas/conta/ClienteDoServidorWeb'
import type { Relogio } from '@/portas/sistema/Relogio'

export type OpcoesDeVinculacao = {
  readonly perfil: PerfilDeServidor
  readonly urlServidor: string
  readonly token: string
  readonly nomeDispositivo: string
  readonly sistema: string
  readonly versaoDoCli: string
}

export type ResumoDeStatusDaConta = {
  readonly vinculado: boolean
  readonly online: boolean
  readonly perfil: PerfilDeServidor
  readonly urlServidor?: string
  readonly email?: string
  readonly nomeDispositivo?: string
  readonly ultimaSincronizacaoEmUtc?: string
  readonly revogado?: boolean
  readonly mensagem: string
}

export class ServicoDeContaDoCli {
  private readonly armazem: ArmazemDeCredenciais
  private readonly cliente: ClienteDoServidorWeb
  private readonly relogio: Relogio
  private readonly armazemChaves?: ArmazemDeChavesSincronizadas

  constructor(
    armazem: ArmazemDeCredenciais,
    cliente: ClienteDoServidorWeb,
    relogio: Relogio,
    armazemChaves?: ArmazemDeChavesSincronizadas,
  ) {
    this.armazem = armazem
    this.cliente = cliente
    this.relogio = relogio
    if (armazemChaves) {
      this.armazemChaves = armazemChaves
    }
  }

  async vincular(opcoes: OpcoesDeVinculacao): Promise<CredencialDeDispositivo> {
    if (!validarFormatoTokenDeVinculacao(opcoes.token)) {
      throw new ErroDeServidorWeb(
        'Token inválido. Use o formato HIVE-XXXX-XXXX gerado no painel web.',
        'token_invalido',
      )
    }
    const validacaoUrl = validarUrlParaPerfil(opcoes.perfil, opcoes.urlServidor)
    if (!validacaoUrl.ok) {
      throw new ErroDeServidorWeb(validacaoUrl.motivo, 'erro_servidor')
    }
    const pareado = await this.cliente.parear(validacaoUrl.urlNormalizada, {
      token: normalizarTokenDeVinculacao(opcoes.token),
      nome: opcoes.nomeDispositivo,
      sistema: opcoes.sistema,
      versaoDoCli: opcoes.versaoDoCli,
    })
    const credencial: CredencialDeDispositivo = {
      perfil: opcoes.perfil,
      urlServidor: validacaoUrl.urlNormalizada,
      credencial: pareado.credencial,
      email: pareado.email,
      dispositivoUuid: pareado.dispositivoUuid,
      nomeDispositivo: pareado.nomeDispositivo,
      vinculadoEmUtc: this.relogio.agora().toISOString(),
    }
    this.armazem.salvar(credencial)
    return credencial
  }

  async desvincular(perfil: PerfilDeServidor): Promise<{ readonly avisouServidor: boolean }> {
    const atual = this.armazem.carregar(perfil)
    let avisouServidor = false
    if (atual) {
      try {
        await this.cliente.revogarDispositivoAtual(atual.urlServidor, atual.credencial)
        avisouServidor = true
      } catch {
        avisouServidor = false
      }
    }
    this.armazem.remover(perfil)
    this.armazemChaves?.remover(perfil)
    return { avisouServidor }
  }

  async consultarStatus(perfil: PerfilDeServidor): Promise<ResumoDeStatusDaConta> {
    const atual = this.armazem.carregar(perfil)
    if (!atual) {
      return {
        vinculado: false,
        online: false,
        perfil,
        mensagem: 'Nenhuma conta vinculada neste perfil. Execute: hivecode login',
      }
    }
    return await this.verificarOnline(atual)
  }

  private async verificarOnline(atual: CredencialDeDispositivo): Promise<ResumoDeStatusDaConta> {
    const base = {
      perfil: atual.perfil,
      urlServidor: atual.urlServidor,
      email: atual.email,
      nomeDispositivo: atual.nomeDispositivo,
      ...(atual.ultimaSincronizacaoEmUtc
        ? { ultimaSincronizacaoEmUtc: atual.ultimaSincronizacaoEmUtc }
        : {}),
    }
    try {
      const info = await this.cliente.consultarDispositivoAtual(atual.urlServidor, atual.credencial)
      return {
        ...base,
        vinculado: true,
        online: true,
        email: info.email,
        nomeDispositivo: info.nomeDispositivo,
        mensagem: 'Conectado e autenticado.',
      }
    } catch (erro) {
      return this.tratarErroDeStatus(atual, base, erro)
    }
  }

  private tratarErroDeStatus(
    atual: CredencialDeDispositivo,
    base: Omit<ResumoDeStatusDaConta, 'vinculado' | 'online' | 'mensagem'>,
    erro: unknown,
  ): ResumoDeStatusDaConta {
    if (
      erro instanceof ErroDeServidorWeb &&
      (erro.codigoServidor === 'dispositivo_revogado' ||
        erro.codigoServidor === 'dispositivo_expirado')
    ) {
      const mensagem = this.armazemChaves
        ? tratarRevogacaoDoDispositivo(
            atual.perfil,
            this.armazem,
            this.armazemChaves,
            erro.codigoServidor,
          ).mensagem
        : erro.message
      return { ...base, vinculado: false, online: true, revogado: true, mensagem }
    }
    return {
      ...base,
      vinculado: true,
      online: false,
      mensagem: erro instanceof Error ? erro.message : 'Servidor indisponível (modo offline).',
    }
  }
}
