import { estimarTokensDoHistorico } from '@/aplicacao/contexto/estimarTokensDoHistorico'
import {
  type PartesDoHistorico,
  resumirMensagensDeFormaDeterministica,
  separarPartesDoHistorico,
} from '@/aplicacao/contexto/resumirMensagensAntigas'
import type { Mensagem } from '@/dominio/conversa/Mensagem'

const PROPORCAO_ALVO_PADRAO = 0.75
const MENSAGENS_RECENTES_PROTEGIDAS_PADRAO = 4
const LIMITE_DE_SAIDA_ANTIGA_PADRAO = 300

export type EtapaDeCompactacao = 'nenhuma' | 'truncamento' | 'resumo' | 'descarte'

export type OpcoesDoCompactador = {
  readonly limiteDeContextoEmTokens: number
  readonly proporcaoAlvo?: number
  readonly mensagensRecentesProtegidas?: number
  readonly limiteDeSaidaAntigaEmCaracteres?: number
  readonly resumidor?: (mensagensAntigas: readonly Mensagem[]) => Promise<string>
}

export type ResultadoDaCompactacao = {
  readonly mensagens: readonly Mensagem[]
  readonly tokensEstimados: number
  readonly etapaAplicada: EtapaDeCompactacao
}

function truncarSaidasAntigas(
  mensagens: readonly Mensagem[],
  limiteEmCaracteres: number,
): readonly Mensagem[] {
  return mensagens.map((mensagem) => {
    if (mensagem.papel !== 'ferramenta' || mensagem.conteudo.length <= limiteEmCaracteres) {
      return mensagem
    }
    const trecho = mensagem.conteudo.slice(0, limiteEmCaracteres)
    return {
      ...mensagem,
      conteudo: `${trecho}\n[saída antiga truncada na compactação]`,
    }
  })
}

export class CompactadorDeHistorico {
  private readonly orcamentoEmTokens: number
  private readonly mensagensRecentesProtegidas: number
  private readonly limiteDeSaidaAntiga: number
  private readonly resumidor:
    | ((mensagensAntigas: readonly Mensagem[]) => Promise<string>)
    | undefined

  constructor(opcoes: OpcoesDoCompactador) {
    const proporcao = opcoes.proporcaoAlvo ?? PROPORCAO_ALVO_PADRAO
    this.orcamentoEmTokens = Math.max(1, Math.floor(opcoes.limiteDeContextoEmTokens * proporcao))
    this.mensagensRecentesProtegidas = Math.max(
      1,
      opcoes.mensagensRecentesProtegidas ?? MENSAGENS_RECENTES_PROTEGIDAS_PADRAO,
    )
    this.limiteDeSaidaAntiga = Math.max(
      40,
      opcoes.limiteDeSaidaAntigaEmCaracteres ?? LIMITE_DE_SAIDA_ANTIGA_PADRAO,
    )
    this.resumidor = opcoes.resumidor
  }

  async compactar(mensagens: readonly Mensagem[]): Promise<ResultadoDaCompactacao> {
    const tokensAtuais = estimarTokensDoHistorico(mensagens)
    if (tokensAtuais <= this.orcamentoEmTokens) {
      return {
        mensagens: [...mensagens],
        tokensEstimados: tokensAtuais,
        etapaAplicada: 'nenhuma',
      }
    }
    const partes = separarPartesDoHistorico(mensagens, this.mensagensRecentesProtegidas)
    if (partes.compactaveis.length === 0) {
      return {
        mensagens: [...mensagens],
        tokensEstimados: tokensAtuais,
        etapaAplicada: 'nenhuma',
      }
    }
    const aposTruncamento = this.aplicarEtapaDeTruncamento(partes)
    if (aposTruncamento) {
      return aposTruncamento
    }
    const aposResumo = await this.aplicarEtapaDeResumo(partes)
    if (aposResumo) {
      return aposResumo
    }
    return this.aplicarEtapaDeDescarte(partes)
  }

  private aplicarEtapaDeTruncamento(partes: PartesDoHistorico): ResultadoDaCompactacao | undefined {
    const truncadas = truncarSaidasAntigas(partes.compactaveis, this.limiteDeSaidaAntiga)
    const candidatas = [...partes.sistema, ...truncadas, ...partes.recentesProtegidas]
    const tokens = estimarTokensDoHistorico(candidatas)
    if (tokens <= this.orcamentoEmTokens) {
      return { mensagens: candidatas, tokensEstimados: tokens, etapaAplicada: 'truncamento' }
    }
    return undefined
  }

  private async aplicarEtapaDeResumo(
    partes: PartesDoHistorico,
  ): Promise<ResultadoDaCompactacao | undefined> {
    const textoDoResumo = this.resumidor
      ? await this.resumidor(partes.compactaveis)
      : resumirMensagensDeFormaDeterministica(partes.compactaveis)
    const mensagemDeResumo: Mensagem = { papel: 'assistente', conteudo: textoDoResumo }
    const candidatas = [...partes.sistema, mensagemDeResumo, ...partes.recentesProtegidas]
    const tokens = estimarTokensDoHistorico(candidatas)
    if (tokens <= this.orcamentoEmTokens) {
      return { mensagens: candidatas, tokensEstimados: tokens, etapaAplicada: 'resumo' }
    }
    return undefined
  }

  private aplicarEtapaDeDescarte(partes: PartesDoHistorico): ResultadoDaCompactacao {
    const protegidas = [...partes.sistema, ...partes.recentesProtegidas]
    return {
      mensagens: protegidas,
      tokensEstimados: estimarTokensDoHistorico(protegidas),
      etapaAplicada: 'descarte',
    }
  }
}
