import type { ResumoDeSessao, Sessao } from '../../dominio/conversa/Sessao'
import type { RepositorioDeSessao } from '../../portas/agente/RepositorioDeSessao'

export class RepositorioDeSessaoFalso implements RepositorioDeSessao {
  private readonly sessoes = new Map<string, Sessao>()

  async salvar(sessao: Sessao): Promise<void> {
    this.sessoes.set(sessao.id, sessao)
  }

  async buscarPorId(id: string): Promise<Sessao | undefined> {
    return this.sessoes.get(id)
  }

  async listar(): Promise<readonly ResumoDeSessao[]> {
    return Array.from(this.sessoes.values()).map((sessao) => ({
      id: sessao.id,
      titulo: sessao.titulo,
      criadaEmUtc: sessao.criadaEmUtc,
      atualizadaEmUtc: sessao.atualizadaEmUtc,
      quantidadeDeMensagens: sessao.mensagens.length,
    }))
  }

  async remover(id: string): Promise<void> {
    this.sessoes.delete(id)
  }
}
