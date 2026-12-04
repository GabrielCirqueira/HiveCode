import type { EntradaDeLog, NivelDeLog } from '../../dominio/eventos/Log'
import type { RegistradorDeLogs } from '../../portas/observabilidade/RegistradorDeLogs'

export class RegistradorDeLogsFalso implements RegistradorDeLogs {
  readonly entradas: EntradaDeLog[]
  private readonly sessaoId: string

  constructor(sessaoId = 'sistema', entradasCompartilhadas: EntradaDeLog[] = []) {
    this.sessaoId = sessaoId
    this.entradas = entradasCompartilhadas
  }

  registrar(
    nivel: NivelDeLog,
    mensagem: string,
    contexto?: Readonly<Record<string, unknown>>,
  ): void {
    const base: EntradaDeLog = {
      nivel,
      ocorridoEmUtc: '2026-01-01T00:00:00.000Z',
      sessaoId: this.sessaoId,
      mensagem,
    }
    this.entradas.push(contexto !== undefined ? { ...base, contexto } : base)
  }

  comSessao(sessaoId: string): RegistradorDeLogs {
    return new RegistradorDeLogsFalso(sessaoId, this.entradas)
  }
}
