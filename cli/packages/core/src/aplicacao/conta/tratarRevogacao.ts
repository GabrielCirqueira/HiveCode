import type { PerfilDeServidor } from '@/dominio/conta/CredencialDeDispositivo'
import type { ArmazemDeChavesSincronizadas } from '@/portas/conta/ArmazemDeChavesSincronizadas'
import type { ArmazemDeCredenciais } from '@/portas/conta/ArmazemDeCredenciais'

const UM_DIA_EM_MS = 24 * 60 * 60 * 1_000
export const DIAS_MAXIMO_OFFLINE_PADRAO = 30

export type ResultadoDeRevogacaoLocal = {
  readonly codigo: 'dispositivo_revogado' | 'dispositivo_expirado'
  readonly mensagem: string
}

export type ResultadoDePrazoOffline = {
  readonly dentroDoPrazo: boolean
  readonly diasSemSincronizar: number
  readonly aviso?: string
}

export function tratarRevogacaoDoDispositivo(
  perfil: PerfilDeServidor,
  armazemCredenciais: ArmazemDeCredenciais,
  armazemChaves: ArmazemDeChavesSincronizadas,
  codigo: 'dispositivo_revogado' | 'dispositivo_expirado',
): ResultadoDeRevogacaoLocal {
  armazemCredenciais.remover(perfil)
  armazemChaves.remover(perfil)
  const motivo =
    codigo === 'dispositivo_expirado'
      ? 'Este dispositivo expirou por inatividade (90 dias sem uso).'
      : 'Este dispositivo foi revogado na web.'
  return {
    codigo,
    mensagem: `${motivo} Credencial e chaves sincronizadas removidas desta máquina. Execute "hivecode login" para reconectar.`,
  }
}

export function avaliarPrazoOffline(
  sincronizadoEmUtc: string | undefined,
  agoraEmMs: number,
  diasMaximoOffline: number = DIAS_MAXIMO_OFFLINE_PADRAO,
): ResultadoDePrazoOffline {
  if (!sincronizadoEmUtc) {
    return { dentroDoPrazo: true, diasSemSincronizar: 0 }
  }
  const instanteMs = Date.parse(sincronizadoEmUtc)
  if (!Number.isFinite(instanteMs)) {
    return { dentroDoPrazo: true, diasSemSincronizar: 0 }
  }
  const limiteDias = Math.max(1, Math.floor(diasMaximoOffline))
  const dias = Math.max(0, Math.floor((agoraEmMs - instanteMs) / UM_DIA_EM_MS))
  if (dias > limiteDias) {
    return {
      dentroDoPrazo: false,
      diasSemSincronizar: dias,
      aviso: `Última sincronização há ${dias} dias (limite offline: ${limiteDias} dias). Conecte-se e execute "hivecode sincronizar" ou "hivecode login".`,
    }
  }
  return { dentroDoPrazo: true, diasSemSincronizar: dias }
}
