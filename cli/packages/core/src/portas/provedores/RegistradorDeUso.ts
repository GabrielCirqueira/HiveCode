import type { RegistroDeUso } from '../../dominio/provedores/RegistroDeUso'

export interface RegistradorDeUso {
  registrar(registro: RegistroDeUso): Promise<void>
}
