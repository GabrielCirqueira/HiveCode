import { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'

export class RequisicaoCancelada extends ErroDoHivecode {
  readonly provedorId: string

  private constructor(provedorId: string, mensagem: string) {
    super('requisicao_cancelada', mensagem)
    this.provedorId = provedorId
  }

  static peloUsuario(provedorId: string): RequisicaoCancelada {
    return new RequisicaoCancelada(
      provedorId,
      `Requisição ao provedor "${provedorId}" cancelada pelo usuário.`,
    )
  }
}
