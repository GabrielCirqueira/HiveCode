import type { EstadoDoProvedor } from '../../../dominio/provedores/EstadoDoProvedor'
import type { RepositorioDeEstadoDosProvedores } from '../../../portas/provedores/RepositorioDeEstadoDosProvedores'

const ESTADO_DISPONIVEL: EstadoDoProvedor = { situacao: 'disponivel' }

export class RepositorioDeEstadoEmMemoria implements RepositorioDeEstadoDosProvedores {
  private readonly estados = new Map<string, EstadoDoProvedor>()

  async obter(provedorId: string): Promise<EstadoDoProvedor> {
    return this.estados.get(provedorId) ?? ESTADO_DISPONIVEL
  }

  async salvar(provedorId: string, estado: EstadoDoProvedor): Promise<void> {
    if (estado.situacao === 'disponivel') {
      this.estados.delete(provedorId)
      return
    }
    this.estados.set(provedorId, estado)
  }

  async listarTodos(): Promise<ReadonlyMap<string, EstadoDoProvedor>> {
    return new Map(this.estados)
  }
}
