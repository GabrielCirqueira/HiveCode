import type { EstadoDoProvedor } from '../../dominio/provedores/EstadoDoProvedor'

export interface RepositorioDeEstadoDosProvedores {
  obter(provedorId: string): Promise<EstadoDoProvedor>
  salvar(provedorId: string, estado: EstadoDoProvedor): Promise<void>
  listarTodos(): Promise<ReadonlyMap<string, EstadoDoProvedor>>
}
