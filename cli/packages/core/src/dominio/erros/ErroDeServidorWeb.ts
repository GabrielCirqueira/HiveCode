import { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'

export type CodigoDeErroDoServidor =
  | 'dispositivo_revogado'
  | 'dispositivo_expirado'
  | 'token_expirado'
  | 'token_invalido'
  | 'token_ja_utilizado'
  | 'cli_desatualizado'
  | 'permissao_insegura'
  | 'rede_indisponivel'
  | 'resposta_invalida'
  | 'erro_servidor'

export class ErroDeServidorWeb extends ErroDoHivecode {
  readonly codigoServidor: CodigoDeErroDoServidor
  readonly statusHttp?: number

  constructor(mensagem: string, codigoServidor: CodigoDeErroDoServidor, statusHttp?: number) {
    super(codigoServidor, mensagem)
    this.name = 'ErroDeServidorWeb'
    this.codigoServidor = codigoServidor
    if (statusHttp !== undefined) {
      this.statusHttp = statusHttp
    }
  }

  static permissaoInsegura(caminho: string): ErroDeServidorWeb {
    return new ErroDeServidorWeb(
      `Permissão insegura no arquivo "${caminho}". Corrija executando: chmod 600 "${caminho}"`,
      'permissao_insegura',
    )
  }

  static redeIndisponivel(url: string): ErroDeServidorWeb {
    return new ErroDeServidorWeb(
      `Não foi possível conectar ao servidor "${url}". Verifique a rede ou o endereço configurado.`,
      'rede_indisponivel',
    )
  }

  static cliDesatualizado(mensagem?: string): ErroDeServidorWeb {
    return new ErroDeServidorWeb(
      mensagem ??
        'Esta versão do Hivecode CLI não é mais suportada pelo servidor. Execute: hivecode atualizar',
      'cli_desatualizado',
      426,
    )
  }
}
