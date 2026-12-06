import type { ConfiguracaoSincronizadaLocal } from '@/dominio/conta/ConfiguracaoSincronizada'
import type { PerfilDeServidor } from '@/dominio/conta/CredencialDeDispositivo'

export interface ArmazemDeChavesSincronizadas {
  carregar(perfil: PerfilDeServidor): ConfiguracaoSincronizadaLocal | undefined
  salvar(perfil: PerfilDeServidor, configuracao: ConfiguracaoSincronizadaLocal): void
  remover(perfil: PerfilDeServidor): void
}
