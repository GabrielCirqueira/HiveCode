import type { ResumoDeSessao, Sessao } from '../../dominio/conversa/Sessao'

export interface RepositorioDeSessao {
  salvar(sessao: Sessao): Promise<void>
  buscarPorId(id: string): Promise<Sessao | undefined>
  listar(): Promise<readonly ResumoDeSessao[]>
  remover(id: string): Promise<void>
}
