import type {
  CredencialDeDispositivo,
  PerfilDeServidor,
} from '@/dominio/conta/CredencialDeDispositivo'
import type { ArmazemDeCredenciais } from '@/portas/conta/ArmazemDeCredenciais'

export class ArmazemDeCredenciaisFalso implements ArmazemDeCredenciais {
  private readonly mapa = new Map<PerfilDeServidor, CredencialDeDispositivo>()

  carregar(perfil: PerfilDeServidor): CredencialDeDispositivo | undefined {
    return this.mapa.get(perfil)
  }

  salvar(credencial: CredencialDeDispositivo): void {
    this.mapa.set(credencial.perfil, credencial)
  }

  remover(perfil: PerfilDeServidor): void {
    this.mapa.delete(perfil)
  }
}
