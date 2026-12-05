import type { z } from 'zod'
import type { ChamadaDeFerramenta } from '@/dominio/conversa/ChamadaDeFerramenta'
import type { RespostaDeConversa, UsoDeTokens } from '@/dominio/conversa/Conversa'
import { ErroDeComunicacaoComProvedor } from '@/dominio/erros/ErroDeComunicacaoComProvedor'
import { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'
import {
  EsquemaDeEventoSseOpenAi,
  extrairUsoDeTokens,
  interpretarArgumentosDeFerramenta,
} from '@/infra/provedores/openai/esquemaRespostaOpenAi'
import { mesclarMetadadosDoProvedor } from '@/infra/provedores/openai/mesclarMetadadosDoProvedor'

type ChamadaEmConstrucao = {
  id: string
  nome: string
  argumentosBrutos: string
  metadadosDoProvedor?: Record<string, unknown>
}

type EventoSseValidado = z.infer<typeof EsquemaDeEventoSseOpenAi>

function ehErroDeAborto(erro: unknown): boolean {
  return erro instanceof Error && erro.name === 'AbortError'
}

export class AcumuladorDeFluxoSse {
  private readonly trechos: string[] = []
  private readonly chamadas = new Map<number, ChamadaEmConstrucao>()
  private uso: UsoDeTokens | undefined
  private finalizouComSucesso = false

  constructor(private readonly provedorId: string) {}

  async consumir(
    corpo: ReadableStream<Uint8Array>,
    aoReceberTrecho: (trecho: string) => void,
  ): Promise<RespostaDeConversa> {
    const leitor = corpo.getReader()
    const decodificador = new TextDecoder()
    let pendente = ''
    try {
      while (true) {
        const leitura = await leitor.read()
        if (leitura.done) {
          break
        }
        pendente += decodificador.decode(leitura.value, { stream: true })
        pendente = this.processarLinhasCompletas(pendente, aoReceberTrecho)
      }
      pendente += decodificador.decode()
      this.processarLinha(pendente, aoReceberTrecho)
    } catch (erro) {
      if (erro instanceof ErroDoHivecode || ehErroDeAborto(erro)) {
        throw erro
      }
      const motivo = erro instanceof Error ? erro.message : 'erro de leitura do fluxo'
      throw ErroDeComunicacaoComProvedor.fluxoInterrompido(this.provedorId, motivo)
    } finally {
      leitor.releaseLock()
    }
    return this.montarRespostaFinal()
  }

  private processarLinhasCompletas(
    buffer: string,
    aoReceberTrecho: (trecho: string) => void,
  ): string {
    const linhas = buffer.split(/\r?\n/)
    const resto = linhas.pop() ?? ''
    for (const linha of linhas) {
      this.processarLinha(linha, aoReceberTrecho)
    }
    return resto
  }

  private processarLinha(linha: string, aoReceberTrecho: (trecho: string) => void): void {
    const aparada = linha.trim()
    if (!aparada.startsWith('data:')) {
      return
    }
    const carga = aparada.slice(5).trim()
    if (carga.length === 0) {
      return
    }
    if (carga === '[DONE]') {
      this.finalizouComSucesso = true
      return
    }
    this.processarCargaJson(carga, aoReceberTrecho)
  }

  private processarCargaJson(carga: string, aoReceberTrecho: (trecho: string) => void): void {
    let bruto: unknown
    try {
      bruto = JSON.parse(carga)
    } catch (erro) {
      const motivo = erro instanceof Error ? erro.message : 'evento SSE truncado'
      throw ErroDeComunicacaoComProvedor.fluxoInterrompido(this.provedorId, motivo)
    }
    const validado = EsquemaDeEventoSseOpenAi.safeParse(bruto)
    if (!validado.success) {
      const motivo = validado.error.issues.map((item) => item.message).join('; ')
      throw ErroDeComunicacaoComProvedor.respostaInvalida(this.provedorId, motivo)
    }
    this.aplicarEvento(validado.data, aoReceberTrecho)
  }

  private aplicarEvento(
    evento: EventoSseValidado,
    aoReceberTrecho: (trecho: string) => void,
  ): void {
    const usoExtraido = extrairUsoDeTokens(evento.usage)
    if (usoExtraido) {
      this.uso = usoExtraido
    }
    const escolha = evento.choices?.[0]
    if (!escolha) {
      return
    }
    if (escolha.finish_reason !== undefined && escolha.finish_reason !== null) {
      this.finalizouComSucesso = true
    }
    const trecho = escolha.delta?.content
    if (typeof trecho === 'string' && trecho.length > 0) {
      this.trechos.push(trecho)
      aoReceberTrecho(trecho)
    }
    const chamadasDelta = escolha.delta?.tool_calls ?? []
    chamadasDelta.forEach((chamada, posicao) => {
      this.acumularChamada(chamada, posicao)
    })
  }

  private acumularChamada(
    delta: NonNullable<
      NonNullable<NonNullable<EventoSseValidado['choices']>[number]['delta']>['tool_calls']
    >[number],
    posicao: number,
  ): void {
    const indice = delta.index ?? posicao
    const existente = this.chamadas.get(indice) ?? { id: '', nome: '', argumentosBrutos: '' }
    if (delta.id) existente.id = delta.id
    if (delta.function?.name) existente.nome += delta.function.name
    if (delta.function?.arguments) existente.argumentosBrutos += delta.function.arguments
    if (delta.extra_content) {
      existente.metadadosDoProvedor = mesclarMetadadosDoProvedor(
        existente.metadadosDoProvedor,
        delta.extra_content,
      )
    }
    this.chamadas.set(indice, existente)
  }

  private montarRespostaFinal(): RespostaDeConversa {
    if (!this.finalizouComSucesso) {
      throw ErroDeComunicacaoComProvedor.fluxoInterrompido(
        this.provedorId,
        'conexão encerrada antes da conclusão da resposta',
      )
    }
    const chamadasOrdenadas = Array.from(this.chamadas.entries())
      .sort(([indiceA], [indiceB]) => indiceA - indiceB)
      .map(([indice, item]) => this.finalizarChamada(indice, item))
    const resposta: RespostaDeConversa = {
      texto: this.trechos.join(''),
      chamadas: chamadasOrdenadas,
      provedorId: this.provedorId,
    }
    return this.uso ? { ...resposta, uso: this.uso } : resposta
  }

  private finalizarChamada(indice: number, item: ChamadaEmConstrucao): ChamadaDeFerramenta {
    if (item.nome.trim().length === 0) {
      throw ErroDeComunicacaoComProvedor.fluxoInterrompido(
        this.provedorId,
        `chamada de ferramenta #${indice} sem nome`,
      )
    }
    const id = item.id.trim().length > 0 ? item.id : `chamada-${indice}`
    return {
      id,
      nome: item.nome,
      argumentos: interpretarArgumentosDeFerramenta(
        item.argumentosBrutos,
        this.provedorId,
        item.nome,
      ),
      ...(item.metadadosDoProvedor !== undefined
        ? { metadadosDoProvedor: item.metadadosDoProvedor }
        : {}),
    }
  }
}
