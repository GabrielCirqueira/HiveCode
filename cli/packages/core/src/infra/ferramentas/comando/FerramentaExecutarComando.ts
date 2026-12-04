import { z } from 'zod'
import type {
  ContextoDeExecucao,
  ResultadoDeComando,
} from '../../../dominio/ferramentas/ContextoDeExecucao'
import type { ResultadoDaFerramenta } from '../../../dominio/ferramentas/ResultadoDaFerramenta'
import { ocultarSegredos } from '../../../dominio/seguranca/ocultarSegredos'
import type { Ferramenta } from '../../../portas/agente/Ferramenta'
import type { ResolvedorDeChaves } from '../../../portas/provedores/ResolvedorDeChaves'
import type { ExecutorDeComandos } from '../../../portas/sistema/ExecutorDeComandos'
import {
  TAMANHO_MAXIMO_DA_SAIDA,
  truncarSaidaDaFerramenta,
} from '../suporte/truncarSaidaDaFerramenta'

const TEMPO_LIMITE_PADRAO_MS = 30_000
const TEMPO_LIMITE_MAXIMO_MS = 300_000
const LIMITE_DE_SAIDA_EM_BYTES = 32_768

const EsquemaExecutarComando = z.object({
  comando: z.string().trim().min(1, 'informe o comando a executar'),
  tempoLimiteMs: z.number().int().positive().max(TEMPO_LIMITE_MAXIMO_MS).optional(),
})

export type ArgumentosExecutarComando = z.infer<typeof EsquemaExecutarComando>

export type OpcoesFerramentaExecutarComando = {
  readonly executorDeComandos: ExecutorDeComandos
  readonly resolvedorDeChaves?: ResolvedorDeChaves
  readonly tempoLimitePadraoMs?: number
  readonly limiteDeSaidaEmBytes?: number
  readonly limiteDeSaidaEmCaracteres?: number
}

function formatarSaidaDeComando(
  resultado: ResultadoDeComando,
  segredos: readonly string[],
): string {
  const blocos: string[] = [`Código de saída: ${resultado.codigoDeSaida}`]
  const padrao = ocultarSegredos(resultado.saidaPadrao.trimEnd(), segredos)
  const erro = ocultarSegredos(resultado.saidaDeErro.trimEnd(), segredos)
  if (padrao.length > 0) {
    blocos.push(`stdout:\n${padrao}`)
  }
  if (erro.length > 0) {
    blocos.push(`stderr:\n${erro}`)
  }
  if (resultado.foiTruncado) {
    blocos.push('[SAÍDA TRUNCADA pelo limite de bytes do comando.]')
  }
  return blocos.join('\n\n')
}

export class FerramentaExecutarComando implements Ferramenta<ArgumentosExecutarComando> {
  readonly nome = 'executarComando'
  readonly descricao =
    'Executa um comando no diretório raiz do projeto com timeout e limite de saída. Ex: {"comando":"bun test","tempoLimiteMs":30000}.'
  readonly esquema = EsquemaExecutarComando

  private readonly executorDeComandos: ExecutorDeComandos
  private readonly resolvedorDeChaves: ResolvedorDeChaves | undefined
  private readonly tempoLimitePadraoMs: number
  private readonly limiteDeSaidaEmBytes: number
  private readonly limiteDeSaidaEmCaracteres: number

  constructor(opcoes: OpcoesFerramentaExecutarComando) {
    this.executorDeComandos = opcoes.executorDeComandos
    this.resolvedorDeChaves = opcoes.resolvedorDeChaves
    this.tempoLimitePadraoMs = opcoes.tempoLimitePadraoMs ?? TEMPO_LIMITE_PADRAO_MS
    this.limiteDeSaidaEmBytes = opcoes.limiteDeSaidaEmBytes ?? LIMITE_DE_SAIDA_EM_BYTES
    this.limiteDeSaidaEmCaracteres = opcoes.limiteDeSaidaEmCaracteres ?? TAMANHO_MAXIMO_DA_SAIDA
  }

  async executar(
    argumentos: ArgumentosExecutarComando,
    contexto: ContextoDeExecucao,
  ): Promise<ResultadoDaFerramenta> {
    const tempoLimiteMs = argumentos.tempoLimiteMs ?? this.tempoLimitePadraoMs
    const opcoesDeExecucao =
      contexto.sinalDeCancelamento !== undefined
        ? {
            comando: argumentos.comando,
            diretorioDeTrabalho: contexto.raizDoProjeto,
            tempoLimiteMs,
            limiteDeSaidaEmBytes: this.limiteDeSaidaEmBytes,
            sinalDeCancelamento: contexto.sinalDeCancelamento,
          }
        : {
            comando: argumentos.comando,
            diretorioDeTrabalho: contexto.raizDoProjeto,
            tempoLimiteMs,
            limiteDeSaidaEmBytes: this.limiteDeSaidaEmBytes,
          }
    const resultado = await this.executorDeComandos.executar(opcoesDeExecucao)
    const segredos = this.resolvedorDeChaves?.listarSegredosConhecidos() ?? []
    if (contexto.sinalDeCancelamento?.aborted) {
      return {
        tipo: 'falha_esperada',
        motivo: 'Execução do comando interrompida pelo usuário.',
      }
    }
    const formatado = truncarSaidaDaFerramenta(
      formatarSaidaDeComando(resultado, segredos),
      this.limiteDeSaidaEmCaracteres,
    )
    if (resultado.expirouTempoLimite) {
      return {
        tipo: 'falha_esperada',
        motivo: `Comando excedeu o tempo limite de ${tempoLimiteMs}ms.\n\n${formatado}`,
      }
    }
    return { tipo: 'sucesso', saida: formatado }
  }
}
