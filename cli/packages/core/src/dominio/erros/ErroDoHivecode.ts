export abstract class ErroDoHivecode extends Error {
  readonly codigo: string

  protected constructor(codigo: string, mensagem: string) {
    super(mensagem)
    this.name = new.target.name
    this.codigo = codigo
  }
}

