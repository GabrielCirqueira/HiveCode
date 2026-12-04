import type { RegistroDeUso } from '../dominio/RegistroDeUso'

export interface RegistradorDeUso {
  registrar(registro: RegistroDeUso): Promise<void>
}

