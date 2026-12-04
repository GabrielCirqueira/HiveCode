import type { NivelDeLog } from '../../dominio/eventos/Log'

export interface RegistradorDeLogs {
  registrar(nivel: NivelDeLog, mensagem: string, contexto?: Readonly<Record<string, unknown>>): void
  comSessao(sessaoId: string): RegistradorDeLogs
}
