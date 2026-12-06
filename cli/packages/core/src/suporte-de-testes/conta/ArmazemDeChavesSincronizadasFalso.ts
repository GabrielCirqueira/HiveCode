import type { ConfiguracaoSincronizadaLocal } from '@/dominio/conta/ConfiguracaoSincronizada'
import type { PerfilDeServidor } from '@/dominio/conta/CredencialDeDispositivo'
import type { ArmazemDeChavesSincronizadas } from '@/portas/conta/ArmazemDeChavesSincronizadas'

export class ArmazemDeChavesSincronizadasFalso implements ArmazemDeChavesSincronizadas {
  private readonly dados = new Map<PerfilDeServidor, ConfiguracaoSincronizadaLocal>()

  carregar(perfil: PerfilDeServidor): ConfiguracaoSincronizadaLocal | undefined {
    return this.dados.get(perfil)
  }

  salvar(perfil: PerfilDeServidor, configuracao: ConfiguracaoSincronizadaLocal): void {
    this.dados.set(perfil, configuracao)
  }

  remover(perfil: PerfilDeServidor): void {
    this.dados.delete(perfil)
  }
}
