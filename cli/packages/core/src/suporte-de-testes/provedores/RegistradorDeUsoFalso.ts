import type { RegistroDeUso } from '../../dominio/provedores/RegistroDeUso'
import type { RegistradorDeUso } from '../../portas/provedores/RegistradorDeUso'

export class RegistradorDeUsoFalso implements RegistradorDeUso {
  readonly registros: RegistroDeUso[] = []
  private erroProgramado: Error | undefined

  falharAoRegistrar(erro: Error): void {
    this.erroProgramado = erro
  }

  async registrar(registro: RegistroDeUso): Promise<void> {
    if (this.erroProgramado) {
      throw this.erroProgramado
    }
    this.registros.push(registro)
  }
}
