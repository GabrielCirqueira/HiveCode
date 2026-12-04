import type {
  AlteracaoDeArquivo,
  ArquivoDesfeito,
  EstadoAnteriorDeArquivo,
  ResultadoDeDesfazer,
} from '../../dominio/ferramentas/AlteracaoDeArquivo'
import type { Relogio } from '../../portas/sistema/Relogio'
import type { SistemaDeArquivos } from '../../portas/sistema/SistemaDeArquivos'

export class HistoricoDeAlteracoes {
  private readonly pilhasPorSessao = new Map<string, AlteracaoDeArquivo[]>()

  constructor(
    private readonly sistemaDeArquivos: SistemaDeArquivos,
    private readonly relogio: Relogio,
  ) {}

  registrar(sessaoId: string, caminho: string, estadoAnterior: EstadoAnteriorDeArquivo): void {
    const pilha = this.pilhasPorSessao.get(sessaoId) ?? []
    pilha.push({
      sessaoId,
      caminho,
      estadoAnterior,
      registradoEmUtc: this.relogio.agoraEmIsoUtc(),
    })
    this.pilhasPorSessao.set(sessaoId, pilha)
  }

  listar(sessaoId: string): readonly AlteracaoDeArquivo[] {
    return [...(this.pilhasPorSessao.get(sessaoId) ?? [])]
  }

  async desfazerUltima(sessaoId: string): Promise<ResultadoDeDesfazer> {
    const pilha = this.pilhasPorSessao.get(sessaoId)
    const ultima = pilha?.pop()
    if (!ultima) {
      return { tipo: 'nada_a_desfazer' }
    }
    const desfeito = await this.reverterAlteracao(ultima)
    return { tipo: 'desfeito', caminho: desfeito.caminho, acao: desfeito.acao }
  }

  async desfazerTodas(sessaoId: string): Promise<readonly ArquivoDesfeito[]> {
    const pilha = this.pilhasPorSessao.get(sessaoId)
    if (!pilha || pilha.length === 0) {
      return []
    }
    const revertidos: ArquivoDesfeito[] = []
    while (pilha.length > 0) {
      const alteracao = pilha.pop()
      if (!alteracao) {
        break
      }
      revertidos.push(await this.reverterAlteracao(alteracao))
    }
    this.pilhasPorSessao.delete(sessaoId)
    return revertidos
  }

  limpar(sessaoId: string): void {
    this.pilhasPorSessao.delete(sessaoId)
  }

  private async reverterAlteracao(alteracao: AlteracaoDeArquivo): Promise<ArquivoDesfeito> {
    if (alteracao.estadoAnterior.existia) {
      await this.sistemaDeArquivos.escreverTexto(
        alteracao.caminho,
        alteracao.estadoAnterior.conteudo,
      )
      return { caminho: alteracao.caminho, acao: 'restaurado' }
    }
    await this.sistemaDeArquivos.remover(alteracao.caminho)
    return { caminho: alteracao.caminho, acao: 'removido' }
  }
}
