import type {
  CredencialDeDispositivo,
  PerfilDeServidor,
} from '@/dominio/conta/CredencialDeDispositivo'

export interface ArmazemDeCredenciais {
  carregar(perfil: PerfilDeServidor): CredencialDeDispositivo | undefined
  salvar(credencial: CredencialDeDispositivo): void
  remover(perfil: PerfilDeServidor): void
}
