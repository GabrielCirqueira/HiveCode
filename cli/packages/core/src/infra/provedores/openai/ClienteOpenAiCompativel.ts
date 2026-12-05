import type { PedidoDeConversa, RespostaDeConversa } from '@/dominio/conversa/Conversa'
import { ChaveDeProvedorInvalida } from '@/dominio/erros/ChaveDeProvedorInvalida'
import { ErroDeComunicacaoComProvedor } from '@/dominio/erros/ErroDeComunicacaoComProvedor'
import { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'
import { LimiteDoProvedorAtingido } from '@/dominio/erros/LimiteDoProvedorAtingido'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import { AcumuladorDeFluxoSse } from '@/infra/provedores/openai/AcumuladorDeFluxoSse'
import { extrairRespostaDeJsonOpenAi } from '@/infra/provedores/openai/esquemaRespostaOpenAi'
import { extrairResetDeCabecalhos } from '@/infra/provedores/openai/extrairResetDeCabecalhos'
import { formatarPedidoOpenAi } from '@/infra/provedores/openai/formatarPedidoOpenAi'
import type { ClienteDeProvedor } from '@/portas/provedores/ClienteDeProvedor'
import type { Relogio } from '@/portas/sistema/Relogio'

const TEMPO_LIMITE_PADRAO_MS = 30_000
const LIMITE_DETALHE_ERRO_HTTP = 300

export type OpcoesDoClienteOpenAi = {
  readonly id: string
  readonly urlBase: string
  readonly modelo: string
  readonly chaveDeApi: string
  readonly tempoLimiteMs?: number
  readonly relogio?: Relogio
  readonly buscarHttp?: typeof fetch
}

type ControleDeAborto = {
  readonly sinal: AbortSignal
  readonly expirouTempoLimite: () => boolean
  readonly limpar: () => void
}

function criarControleDeAborto(
  tempoLimiteMs: number,
  sinalExterno?: AbortSignal,
): ControleDeAborto {
  const controlador = new AbortController()
  let expirou = false
  const temporizador = setTimeout(() => {
    expirou = true
    controlador.abort()
  }, tempoLimiteMs)
  const aoCancelarExternamente = () => {
    controlador.abort()
  }
  if (sinalExterno?.aborted) {
    controlador.abort()
  } else {
    sinalExterno?.addEventListener('abort', aoCancelarExternamente, { once: true })
  }
  return {
    sinal: controlador.signal,
    expirouTempoLimite: () => expirou,
    limpar: () => {
      clearTimeout(temporizador)
      sinalExterno?.removeEventListener('abort', aoCancelarExternamente)
    },
  }
}

export class ClienteOpenAiCompativel implements ClienteDeProvedor {
  readonly id: string
  private readonly urlDeConclusao: string
  private readonly modelo: string
  private readonly chaveDeApi: string
  private readonly tempoLimiteMs: number
  private readonly relogio: Relogio | undefined
  private readonly buscarHttp: typeof fetch

  constructor(opcoes: OpcoesDoClienteOpenAi) {
    this.id = opcoes.id
    this.urlDeConclusao = `${opcoes.urlBase.replace(/\/+$/, '')}/chat/completions`
    this.modelo = opcoes.modelo
    this.chaveDeApi = opcoes.chaveDeApi
    this.tempoLimiteMs = opcoes.tempoLimiteMs ?? TEMPO_LIMITE_PADRAO_MS
    this.relogio = opcoes.relogio
    this.buscarHttp = opcoes.buscarHttp ?? fetch
  }

  async conversar(pedido: PedidoDeConversa): Promise<RespostaDeConversa> {
    const usarStream = pedido.aoReceberTrecho !== undefined
    const controle = criarControleDeAborto(this.tempoLimiteMs, pedido.sinalDeCancelamento)
    try {
      const resposta = await this.enviarRequisicao(pedido, usarStream, controle.sinal)
      await this.validarStatusHttp(resposta)
      if (pedido.aoReceberTrecho) {
        return await this.lerFluxoSse(resposta, pedido.aoReceberTrecho)
      }
      return await this.lerRespostaJson(resposta)
    } catch (erro) {
      throw this.converterErro(erro, controle.expirouTempoLimite(), pedido.sinalDeCancelamento)
    } finally {
      controle.limpar()
    }
  }

  private async enviarRequisicao(
    pedido: PedidoDeConversa,
    usarStream: boolean,
    sinal: AbortSignal,
  ): Promise<Response> {
    const corpo = formatarPedidoOpenAi(this.modelo, pedido, usarStream, this.id)
    return await this.buscarHttp(this.urlDeConclusao, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.chaveDeApi}`,
      },
      body: JSON.stringify(corpo),
      signal: sinal,
    })
  }

  private async validarStatusHttp(resposta: Response): Promise<void> {
    if (resposta.ok) {
      return
    }
    if (resposta.status === 401 || resposta.status === 403) {
      throw ChaveDeProvedorInvalida.paraProvedor(this.id)
    }
    if (resposta.status === 429) {
      const agoraEmMs = this.relogio ? this.relogio.agoraEmMilissegundos() : Date.now()
      const resetEmUtc = extrairResetDeCabecalhos(resposta.headers, agoraEmMs)
      throw LimiteDoProvedorAtingido.paraProvedor(this.id, resetEmUtc)
    }
    const detalheBruto = await resposta.text().catch(() => '')
    const detalheSeguro = ocultarSegredos(detalheBruto.slice(0, LIMITE_DETALHE_ERRO_HTTP), [
      this.chaveDeApi,
    ])
    throw ErroDeComunicacaoComProvedor.respostaHttp(this.id, resposta.status, detalheSeguro)
  }

  private async lerRespostaJson(resposta: Response): Promise<RespostaDeConversa> {
    let dados: unknown
    try {
      dados = await resposta.json()
    } catch (erro) {
      const motivo = erro instanceof Error ? erro.message : 'corpo JSON inválido'
      throw ErroDeComunicacaoComProvedor.respostaInvalida(this.id, motivo)
    }
    return extrairRespostaDeJsonOpenAi(dados, this.id)
  }

  private async lerFluxoSse(
    resposta: Response,
    aoReceberTrecho: (trecho: string) => void,
  ): Promise<RespostaDeConversa> {
    if (!resposta.body) {
      throw ErroDeComunicacaoComProvedor.fluxoInterrompido(this.id, 'resposta sem corpo de stream')
    }
    const acumulador = new AcumuladorDeFluxoSse(this.id)
    return await acumulador.consumir(resposta.body, aoReceberTrecho)
  }

  private converterErro(
    erro: unknown,
    expirouTempoLimite: boolean,
    sinalExterno?: AbortSignal,
  ): Error {
    if (expirouTempoLimite) {
      return ErroDeComunicacaoComProvedor.tempoEsgotado(this.id, this.tempoLimiteMs)
    }
    if (erro instanceof ErroDoHivecode) {
      return erro
    }
    if (sinalExterno?.aborted) {
      return ErroDeComunicacaoComProvedor.fluxoInterrompido(
        this.id,
        'requisição cancelada pelo usuário',
      )
    }
    const motivoBruto = erro instanceof Error ? erro.message : 'erro desconhecido de rede'
    const motivoSeguro = ocultarSegredos(motivoBruto, [this.chaveDeApi])
    return ErroDeComunicacaoComProvedor.falhaDeRede(this.id, motivoSeguro)
  }
}
