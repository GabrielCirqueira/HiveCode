export interface ResolvedorDeChaves {
  obterChave(variavelDaChave: string): string | undefined
  listarSegredosConhecidos(): readonly string[]
}
