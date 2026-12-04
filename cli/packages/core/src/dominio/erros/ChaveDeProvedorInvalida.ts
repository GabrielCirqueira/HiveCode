import { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'

export class ChaveDeProvedorInvalida extends ErroDoHivecode {
  readonly provedorId: string

  private constructor(provedorId: string, mensagem: string) {
    super('CHAVE_DE_PROVEDOR_INVALIDA', mensagem)
    this.provedorId = provedorId
  }

  static paraProvedor(provedorId: string): ChaveDeProvedorInvalida {
    return new ChaveDeProvedorInvalida(
      provedorId,
      `A chave de API do provedor "${provedorId}" foi recusada. Confira a variável configurada no .env e execute hivecode doctor.`,
    )
  }
}
