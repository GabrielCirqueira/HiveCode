import { escolherRegraMaisEspecifica } from '@/aplicacao/permissoes/corresponderPadraoDePermissao'
import type {
  AcaoDePermissao,
  ConsultaDePermissao,
  RegraDePermissao,
  ResultadoDePermissao,
} from '@/dominio/seguranca/Permissao'
import type { SolicitadorDeAprovacao } from '@/portas/agente/SolicitadorDeAprovacao'
import type { BarramentoDeEventos } from '@/portas/observabilidade/BarramentoDeEventos'

const FERRAMENTAS_SEGURAS_PADRAO: readonly string[] = [
  'lerArquivo',
  'listarArquivos',
  'buscarTexto',
  'buscarArquivos',
]

export type OpcoesDoAvaliadorDePermissao = {
  readonly regras?: readonly RegraDePermissao[]
  readonly solicitador?: SolicitadorDeAprovacao
  readonly barramentoDeEventos?: BarramentoDeEventos
  readonly modoAutomatico?: boolean
  readonly ferramentasSegurasPorPadrao?: readonly string[]
}

export class AvaliadorDePermissao {
  private readonly regrasConfiguradas: readonly RegraDePermissao[]
  private readonly regrasDeSessao: RegraDePermissao[] = []
  private readonly solicitador: SolicitadorDeAprovacao | undefined
  private readonly barramentoDeEventos: BarramentoDeEventos | undefined
  private readonly modoAutomatico: boolean
  private readonly ferramentasSeguras: ReadonlySet<string>

  constructor(opcoes: OpcoesDoAvaliadorDePermissao = {}) {
    this.regrasConfiguradas = [...(opcoes.regras ?? [])]
    this.solicitador = opcoes.solicitador
    this.barramentoDeEventos = opcoes.barramentoDeEventos
    this.modoAutomatico = opcoes.modoAutomatico ?? false
    this.ferramentasSeguras = new Set(
      opcoes.ferramentasSegurasPorPadrao ?? FERRAMENTAS_SEGURAS_PADRAO,
    )
  }

  adicionarRegraDeSessao(regra: RegraDePermissao): void {
    this.regrasDeSessao.push(regra)
  }

  avaliarRegra(consulta: ConsultaDePermissao): AcaoDePermissao {
    const todas = [...this.regrasConfiguradas, ...this.regrasDeSessao]
    const vencedora = escolherRegraMaisEspecifica(todas, consulta)
    if (vencedora) {
      return vencedora.acao
    }
    return this.ferramentasSeguras.has(consulta.ferramenta) ? 'permitir' : 'perguntar'
  }

  async verificar(consulta: ConsultaDePermissao): Promise<ResultadoDePermissao> {
    const acao = this.avaliarRegra(consulta)
    if (acao === 'permitir') {
      return { permitido: true }
    }
    if (acao === 'negar') {
      return {
        permitido: false,
        motivo: `Ação "${consulta.ferramenta}" em "${consulta.alvo}" bloqueada por regra de permissão.`,
      }
    }
    if (this.modoAutomatico) {
      return { permitido: true }
    }
    return await this.solicitarAprovacaoDoUsuario(consulta)
  }

  private async solicitarAprovacaoDoUsuario(
    consulta: ConsultaDePermissao,
  ): Promise<ResultadoDePermissao> {
    if (!this.solicitador) {
      return {
        permitido: false,
        motivo: `Ação "${consulta.ferramenta}" em "${consulta.alvo}" requer aprovação do usuário, mas nenhum solicitador está configurado.`,
      }
    }
    this.barramentoDeEventos?.emitir({
      tipo: 'AprovacaoSolicitada',
      acao: consulta.ferramenta,
      detalhe: consulta.detalhe,
    })
    const decisao = await this.solicitador.solicitar({
      acao: consulta.ferramenta,
      alvo: consulta.alvo,
      detalhe: consulta.detalhe,
    })
    if (decisao === 'permitir_uma_vez') {
      return { permitido: true }
    }
    if (decisao === 'permitir_sempre') {
      this.adicionarRegraDeSessao({
        ferramenta: consulta.ferramenta,
        tipoDeAlvo: consulta.tipoDeAlvo,
        padrao: consulta.alvo,
        acao: 'permitir',
      })
      return { permitido: true }
    }
    return {
      permitido: false,
      motivo: `Ação "${consulta.ferramenta}" em "${consulta.alvo}" negada pelo usuário.`,
    }
  }
}
