import { escolherRegraMaisEspecifica } from '@/aplicacao/permissoes/corresponderPadraoDePermissao'
import { ehComandoSensivel } from '@/dominio/seguranca/ehComandoSensivel'
import { ehComandoSomenteLeitura } from '@/dominio/seguranca/ehComandoSomenteLeitura'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import type {
  AcaoDePermissao,
  ConsultaDePermissao,
  RegraDePermissao,
  ResultadoDePermissao,
} from '@/dominio/seguranca/Permissao'
import type { SolicitadorDeAprovacao } from '@/portas/agente/SolicitadorDeAprovacao'
import type { BarramentoDeEventos } from '@/portas/observabilidade/BarramentoDeEventos'
import type { ResolvedorDeChaves } from '@/portas/provedores/ResolvedorDeChaves'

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
  readonly resolvedorDeChaves?: ResolvedorDeChaves
  readonly modoAutomatico?: boolean
  readonly ferramentasSegurasPorPadrao?: readonly string[]
}

export class AvaliadorDePermissao {
  private readonly regrasConfiguradas: readonly RegraDePermissao[]
  private readonly regrasDeSessao: RegraDePermissao[] = []
  private readonly solicitador: SolicitadorDeAprovacao | undefined
  private readonly barramentoDeEventos: BarramentoDeEventos | undefined
  private readonly resolvedorDeChaves: ResolvedorDeChaves | undefined
  private readonly modoAutomatico: boolean
  private readonly ferramentasSeguras: ReadonlySet<string>

  constructor(opcoes: OpcoesDoAvaliadorDePermissao = {}) {
    this.regrasConfiguradas = [...(opcoes.regras ?? [])]
    this.solicitador = opcoes.solicitador
    this.barramentoDeEventos = opcoes.barramentoDeEventos
    this.resolvedorDeChaves = opcoes.resolvedorDeChaves
    this.modoAutomatico = opcoes.modoAutomatico ?? false
    this.ferramentasSeguras = new Set(
      opcoes.ferramentasSegurasPorPadrao ?? FERRAMENTAS_SEGURAS_PADRAO,
    )
  }

  adicionarRegraDeSessao(regra: RegraDePermissao): void {
    this.regrasDeSessao.push(regra)
  }

  avaliarRegra(consulta: ConsultaDePermissao): AcaoDePermissao {
    if (consulta.ferramenta === 'executarComando' && ehComandoSensivel(consulta.alvo)) {
      return 'perguntar'
    }
    const todas = [...this.regrasConfiguradas, ...this.regrasDeSessao]
    const vencedora = escolherRegraMaisEspecifica(todas, consulta)
    if (vencedora) {
      return vencedora.acao
    }
    if (consulta.ferramenta === 'executarComando' && ehComandoSomenteLeitura(consulta.alvo)) {
      return 'permitir'
    }
    return this.ferramentasSeguras.has(consulta.ferramenta) ? 'permitir' : 'perguntar'
  }

  async verificar(consulta: ConsultaDePermissao): Promise<ResultadoDePermissao> {
    const sensivel = consulta.ferramenta === 'executarComando' && ehComandoSensivel(consulta.alvo)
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
    if (this.modoAutomatico && !sensivel) {
      return { permitido: true }
    }
    return await this.solicitarAprovacaoDoUsuario(consulta, sensivel)
  }

  private async solicitarAprovacaoDoUsuario(
    consulta: ConsultaDePermissao,
    sensivel: boolean,
  ): Promise<ResultadoDePermissao> {
    const segredos = this.resolvedorDeChaves?.listarSegredosConhecidos() ?? []
    const alvoSeguro = ocultarSegredos(consulta.alvo, segredos)
    const detalheBase = ocultarSegredos(consulta.detalhe, segredos)
    const detalheSeguro = sensivel ? `[AVISO: pode expor chaves] ${detalheBase}` : detalheBase
    if (!this.solicitador) {
      return {
        permitido: false,
        motivo: `Ação "${consulta.ferramenta}" em "${alvoSeguro}" requer aprovação do usuário, mas nenhum solicitador está configurado.`,
      }
    }
    this.barramentoDeEventos?.emitir({
      tipo: 'AprovacaoSolicitada',
      acao: consulta.ferramenta,
      detalhe: detalheSeguro,
    })
    const decisao = await this.solicitador.solicitar({
      acao: consulta.ferramenta,
      alvo: alvoSeguro,
      detalhe: detalheSeguro,
    })
    if (decisao === 'permitir_uma_vez') {
      return { permitido: true }
    }
    if (decisao === 'permitir_sempre' && !sensivel) {
      this.adicionarRegraDeSessao({
        ferramenta: consulta.ferramenta,
        tipoDeAlvo: consulta.tipoDeAlvo,
        padrao: consulta.alvo,
        acao: 'permitir',
      })
      return { permitido: true }
    }
    if (decisao === 'permitir_sempre') {
      return { permitido: true }
    }
    return {
      permitido: false,
      motivo: `Ação "${consulta.ferramenta}" em "${alvoSeguro}" negada pelo usuário.`,
    }
  }
}
