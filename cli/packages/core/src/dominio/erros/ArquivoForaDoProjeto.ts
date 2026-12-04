import { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'

export class ArquivoForaDoProjeto extends ErroDoHivecode {
  readonly caminho: string

  private constructor(caminho: string, mensagem: string) {
    super('ARQUIVO_FORA_DO_PROJETO', mensagem)
    this.caminho = caminho
  }

  static noCaminho(caminho: string): ArquivoForaDoProjeto {
    return new ArquivoForaDoProjeto(
      caminho,
      `O caminho "${caminho}" está fora da raiz do projeto. Informe um caminho relativo dentro do projeto atual.`,
    )
  }
}
