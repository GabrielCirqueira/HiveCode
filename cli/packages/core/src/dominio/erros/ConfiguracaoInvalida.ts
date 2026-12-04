import { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'

export class ConfiguracaoInvalida extends ErroDoHivecode {
  readonly origem: string
  readonly detalhes: readonly string[]

  private constructor(origem: string, detalhes: readonly string[], mensagem: string) {
    super('CONFIGURACAO_INVALIDA', mensagem)
    this.origem = origem
    this.detalhes = detalhes
  }

  static arquivoNaoEncontrado(caminho: string): ConfiguracaoInvalida {
    return new ConfiguracaoInvalida(
      caminho,
      [`Arquivo não encontrado: ${caminho}`],
      `Arquivo de configuração não encontrado em "${caminho}". Crie um providers.json válido a partir do modelo do projeto.`,
    )
  }

  static jsonInvalido(caminho: string, motivo: string): ConfiguracaoInvalida {
    return new ConfiguracaoInvalida(
      caminho,
      [motivo],
      `O arquivo de configuração "${caminho}" não contém JSON válido (${motivo}). Corrija a sintaxe JSON e tente novamente.`,
    )
  }

  static camposInvalidos(origem: string, detalhes: readonly string[]): ConfiguracaoInvalida {
    const lista = detalhes.join('; ')
    return new ConfiguracaoInvalida(
      origem,
      detalhes,
      `Configuração inválida em "${origem}": ${lista}. Corrija os campos indicados e tente novamente.`,
    )
  }
}
