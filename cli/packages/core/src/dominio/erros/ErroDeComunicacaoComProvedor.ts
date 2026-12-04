import { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'

export type OpcoesDeErroDeComunicacao = {
  readonly provedorId: string
  readonly mensagem: string
  readonly ehTemporario: boolean
  readonly statusHttp?: number
}

export class ErroDeComunicacaoComProvedor extends ErroDoHivecode {
  readonly provedorId: string
  readonly statusHttp: number | undefined
  readonly ehTemporario: boolean

  private constructor(opcoes: OpcoesDeErroDeComunicacao) {
    super('ERRO_DE_COMUNICACAO_COM_PROVEDOR', opcoes.mensagem)
    this.provedorId = opcoes.provedorId
    this.statusHttp = opcoes.statusHttp
    this.ehTemporario = opcoes.ehTemporario
  }

  static tempoEsgotado(provedorId: string, tempoLimiteMs: number): ErroDeComunicacaoComProvedor {
    return new ErroDeComunicacaoComProvedor({
      provedorId,
      ehTemporario: true,
      mensagem: `A requisição ao provedor "${provedorId}" excedeu o tempo limite de ${tempoLimiteMs}ms. Tente novamente ou verifique a conexão.`,
    })
  }

  static falhaDeRede(provedorId: string, motivo: string): ErroDeComunicacaoComProvedor {
    return new ErroDeComunicacaoComProvedor({
      provedorId,
      ehTemporario: true,
      mensagem: `Falha de rede ao comunicar com o provedor "${provedorId}": ${motivo}. Verifique sua conexão e a urlBase configurada.`,
    })
  }

  static respostaHttp(
    provedorId: string,
    statusHttp: number,
    detalhe: string,
  ): ErroDeComunicacaoComProvedor {
    const ehTemporario = statusHttp >= 500 || statusHttp === 408
    const resumo = detalhe.trim().length > 0 ? `: ${detalhe.trim()}` : ''
    return new ErroDeComunicacaoComProvedor({
      provedorId,
      statusHttp,
      ehTemporario,
      mensagem: `O provedor "${provedorId}" respondeu com HTTP ${statusHttp}${resumo}. Confira o modelo e a configuração do provedor.`,
    })
  }

  static respostaInvalida(provedorId: string, motivo: string): ErroDeComunicacaoComProvedor {
    return new ErroDeComunicacaoComProvedor({
      provedorId,
      ehTemporario: false,
      mensagem: `Resposta inválida recebida do provedor "${provedorId}": ${motivo}. Verifique se o endpoint segue o formato compatível com OpenAI.`,
    })
  }

  static fluxoInterrompido(provedorId: string, motivo: string): ErroDeComunicacaoComProvedor {
    return new ErroDeComunicacaoComProvedor({
      provedorId,
      ehTemporario: true,
      mensagem: `O streaming do provedor "${provedorId}" foi interrompido antes do fim: ${motivo}. Tente reenviar a solicitação.`,
    })
  }
}
