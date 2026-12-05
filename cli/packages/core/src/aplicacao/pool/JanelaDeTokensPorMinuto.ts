const JANELA_DE_MINUTO_EM_MS = 60_000

type RegistroDeJanela = {
  readonly instanteEmMs: number
  readonly tokens: number
}

export class JanelaDeTokensPorMinuto {
  private readonly registrosPorProvedor = new Map<string, RegistroDeJanela[]>()

  obterUsoAtual(provedorId: string, agoraEmMs: number): number {
    const ativos = this.limparExpirados(provedorId, agoraEmMs)
    let soma = 0
    for (const item of ativos) {
      soma += item.tokens
    }
    return soma
  }

  registrar(provedorId: string, tokens: number, agoraEmMs: number): void {
    if (tokens <= 0) {
      return
    }
    const ativos = this.limparExpirados(provedorId, agoraEmMs)
    ativos.push({ instanteEmMs: agoraEmMs, tokens })
    this.registrosPorProvedor.set(provedorId, ativos)
  }

  estimarRetornoEmUtc(provedorId: string, agoraEmMs: number): string {
    const ativos = this.limparExpirados(provedorId, agoraEmMs)
    const maisAntigo = ativos[0]
    const instanteDeRetorno = maisAntigo
      ? maisAntigo.instanteEmMs + JANELA_DE_MINUTO_EM_MS
      : agoraEmMs + JANELA_DE_MINUTO_EM_MS
    return new Date(Math.max(agoraEmMs + 1_000, instanteDeRetorno)).toISOString()
  }

  private limparExpirados(provedorId: string, agoraEmMs: number): RegistroDeJanela[] {
    const corte = agoraEmMs - JANELA_DE_MINUTO_EM_MS
    const atuais = this.registrosPorProvedor.get(provedorId) ?? []
    const ativos = atuais.filter((item) => item.instanteEmMs > corte)
    this.registrosPorProvedor.set(provedorId, ativos)
    return ativos
  }
}
