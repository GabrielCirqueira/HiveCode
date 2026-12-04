import { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'

export class LimiteDePassosExcedido extends ErroDoHivecode {
  readonly limite: number

  private constructor(limite: number, mensagem: string) {
    super('LIMITE_DE_PASSOS_EXCEDIDO', mensagem)
    this.limite = limite
  }

  static criar(limite: number): LimiteDePassosExcedido {
    return new LimiteDePassosExcedido(
      limite,
      `O agente atingiu o teto de ${limite} passos nesta solicitação. Divida o pedido em etapas menores e tente novamente.`,
    )
  }
}
