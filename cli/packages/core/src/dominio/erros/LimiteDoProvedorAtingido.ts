import { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'

export class LimiteDoProvedorAtingido extends ErroDoHivecode {
  readonly provedorId: string
  readonly resetEmUtc: string | undefined

  private constructor(provedorId: string, resetEmUtc: string | undefined, mensagem: string) {
    super('LIMITE_DO_PROVEDOR_ATINGIDO', mensagem)
    this.provedorId = provedorId
    this.resetEmUtc = resetEmUtc
  }

  static paraProvedor(provedorId: string, resetEmUtc?: string): LimiteDoProvedorAtingido {
    const orientacao = resetEmUtc
      ? `Aguarde até ${resetEmUtc} ou utilize outro provedor do pool.`
      : 'Aguarde o reset da cota ou utilize outro provedor do pool.'
    return new LimiteDoProvedorAtingido(
      provedorId,
      resetEmUtc,
      `O provedor "${provedorId}" atingiu o limite de requisições. ${orientacao}`,
    )
  }
}
