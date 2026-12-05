import type { ContextoDeExecucao } from '@/dominio/ferramentas/ContextoDeExecucao'
import type { ConfiguracaoDeVerificacao } from '@/dominio/projeto/ConfiguracaoDeProjeto'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import type { BarramentoDeEventos } from '@/portas/observabilidade/BarramentoDeEventos'
import type { ExecutorDeComandos } from '@/portas/sistema/ExecutorDeComandos'

const LIMITE_DE_SAIDA_VERIFICACAO = 3_000
const LIMITE_BYTES_COMANDO_VERIFICACAO = 65_536

export type OpcoesDoVerificadorDeProjeto = {
  readonly configuracao: ConfiguracaoDeVerificacao
  readonly executorDeComandos: ExecutorDeComandos
  readonly barramentoDeEventos?: BarramentoDeEventos
  readonly segredos?: readonly string[]
}

export type ResultadoDaVerificacao = {
  readonly passou: boolean
  readonly resumo: string
  readonly saidaTruncada: string
  readonly errosEncontrados: number
}

function truncarSaida(texto: string, segredos: readonly string[]): string {
  const seguro = ocultarSegredos(texto.trim(), segredos)
  if (seguro.length <= LIMITE_DE_SAIDA_VERIFICACAO) {
    return seguro
  }
  return `${seguro.slice(0, LIMITE_DE_SAIDA_VERIFICACAO)}\n[saída da verificação truncada]`
}

export class VerificadorDeProjeto {
  constructor(private readonly opcoes: OpcoesDoVerificadorDeProjeto) {}

  get ativo(): boolean {
    const { configuracao } = this.opcoes
    return configuracao.quando === 'apos_editar' && configuracao.comandos.length > 0
  }

  get rodadasDeCorrecao(): number {
    return this.opcoes.configuracao.rodadasDeCorrecao
  }

  async verificar(contexto: ContextoDeExecucao): Promise<ResultadoDaVerificacao> {
    const { configuracao, executorDeComandos, barramentoDeEventos } = this.opcoes
    const segredos = this.opcoes.segredos ?? []
    barramentoDeEventos?.emitir({ tipo: 'FerramentaIniciada', nome: 'verificacao' })
    const falhas: string[] = []
    for (const comando of configuracao.comandos) {
      const execucao = await executorDeComandos.executar({
        comando,
        diretorioDeTrabalho: contexto.raizDoProjeto,
        tempoLimiteMs: configuracao.tempoLimiteMs,
        limiteDeSaidaEmBytes: LIMITE_BYTES_COMANDO_VERIFICACAO,
        ...(contexto.sinalDeCancelamento
          ? { sinalDeCancelamento: contexto.sinalDeCancelamento }
          : {}),
      })
      if (execucao.codigoDeSaida !== 0 || execucao.expirouTempoLimite) {
        const corpo = [execucao.saidaPadrao, execucao.saidaDeErro]
          .filter((s) => s.trim().length > 0)
          .join('\n')
        falhas.push(`$ ${comando} (código ${execucao.codigoDeSaida})\n${corpo}`)
      }
    }
    const passou = falhas.length === 0
    const resumo = passou
      ? 'verificação passou'
      : `verificação falhou · ${falhas.length} comando(s) com erro`
    barramentoDeEventos?.emitir({
      tipo: 'FerramentaConcluida',
      nome: 'verificacao',
      sucesso: passou,
      ...(passou ? {} : { motivo: resumo }),
    })
    return {
      passou,
      resumo,
      saidaTruncada: truncarSaida(falhas.join('\n\n'), segredos),
      errosEncontrados: falhas.length,
    }
  }
}
