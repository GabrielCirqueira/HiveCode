import { gerarTituloDeSessao } from '@/dominio/conversa/gerarTituloDeSessao'
import type { Mensagem } from '@/dominio/conversa/Mensagem'
import type { ResumoDeSessao, Sessao } from '@/dominio/conversa/Sessao'
import type { RepositorioDeSessao } from '@/portas/agente/RepositorioDeSessao'
import type { Relogio } from '@/portas/sistema/Relogio'

const TITULO_INICIAL_PADRAO = 'Nova sessão'

export class SessaoAtiva {
  private readonly provedorFixoPorSessao = new Map<string, string>()
  private readonly filaDeSalvamento = new Map<string, Promise<void>>()
  private erroDeSalvamentoAvisado = false

  constructor(
    private readonly repositorioDeSessao: RepositorioDeSessao,
    private readonly relogio: Relogio,
  ) {}

  definirProvedorFixo(sessaoId: string, provedorId: string | undefined): void {
    if (provedorId === undefined || provedorId === 'auto') {
      this.provedorFixoPorSessao.delete(sessaoId)
      return
    }
    this.provedorFixoPorSessao.set(sessaoId, provedorId)
  }

  obterProvedorFixo(sessaoId: string): string | undefined {
    return this.provedorFixoPorSessao.get(sessaoId)
  }

  criarNova(id: string, tituloInicial = TITULO_INICIAL_PADRAO): Sessao {
    const agora = this.relogio.agoraEmIsoUtc()
    return {
      id,
      titulo: tituloInicial,
      criadaEmUtc: agora,
      atualizadaEmUtc: agora,
      mensagens: [],
    }
  }

  private montarSessaoAtualizada(sessao: Sessao, mensagens: readonly Mensagem[]): Sessao {
    const precisaDeTitulo =
      sessao.titulo.trim().length === 0 || sessao.titulo.trim() === TITULO_INICIAL_PADRAO
    const titulo = precisaDeTitulo ? gerarTituloDeSessao(mensagens) : sessao.titulo
    return {
      id: sessao.id,
      titulo,
      criadaEmUtc: sessao.criadaEmUtc,
      atualizadaEmUtc: this.relogio.agoraEmIsoUtc(),
      mensagens: [...mensagens],
    }
  }

  async registrarHistorico(sessao: Sessao, mensagens: readonly Mensagem[]): Promise<Sessao> {
    const atualizada = this.montarSessaoAtualizada(sessao, mensagens)
    await this.repositorioDeSessao.salvar(atualizada)
    return atualizada
  }

  registrarHistoricoEmFila(
    sessao: Sessao,
    mensagens: readonly Mensagem[],
    aoFalhar?: (erro: unknown) => void,
  ): Sessao {
    const atualizada = this.montarSessaoAtualizada(sessao, mensagens)
    const anterior = this.filaDeSalvamento.get(sessao.id) ?? Promise.resolve()
    const proxima = anterior
      .then(async () => {
        await this.repositorioDeSessao.salvar(atualizada)
      })
      .catch((erro: unknown) => {
        if (!this.erroDeSalvamentoAvisado) {
          this.erroDeSalvamentoAvisado = true
          aoFalhar?.(erro)
        }
      })
    this.filaDeSalvamento.set(sessao.id, proxima)
    return atualizada
  }

  async aguardarSalvamentosPendentes(): Promise<void> {
    await Promise.all([...this.filaDeSalvamento.values()])
  }

  async retomar(id: string): Promise<Sessao | undefined> {
    return await this.repositorioDeSessao.buscarPorId(id)
  }

  async listar(): Promise<readonly ResumoDeSessao[]> {
    return await this.repositorioDeSessao.listar()
  }

  async apagar(id: string): Promise<void> {
    await this.repositorioDeSessao.remover(id)
  }
}
