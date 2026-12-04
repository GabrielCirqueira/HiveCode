import type { ResolvedorDeChaves } from '../../portas/provedores/ResolvedorDeChaves'

export class ResolvedorDeChavesFalso implements ResolvedorDeChaves {
  private readonly chaves = new Map<string, string>()

  constructor(chavesIniciais: Readonly<Record<string, string>> = {}) {
    for (const [variavel, valor] of Object.entries(chavesIniciais)) {
      const limpo = valor.trim()
      if (limpo.length > 0) {
        this.chaves.set(variavel, limpo)
      }
    }
  }

  definir(variavelDaChave: string, valor: string): void {
    const limpo = valor.trim()
    if (limpo.length === 0) {
      this.chaves.delete(variavelDaChave)
      return
    }
    this.chaves.set(variavelDaChave, limpo)
  }

  obterChave(variavelDaChave: string): string | undefined {
    return this.chaves.get(variavelDaChave)
  }

  listarSegredosConhecidos(): readonly string[] {
    return Array.from(new Set(this.chaves.values()))
  }
}
