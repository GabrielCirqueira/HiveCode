import type { ContextoDeExecucao } from '@/dominio/ferramentas/ContextoDeExecucao'
import type { ConfiguracaoDeVerificacao } from '@/dominio/projeto/ConfiguracaoDeProjeto'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import type { BarramentoDeEventos } from '@/portas/observabilidade/BarramentoDeEventos'
import type { ExecutorDeComandos } from '@/portas/sistema/ExecutorDeComandos'
import type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

const LIMITE_DE_SAIDA_VERIFICACAO = 3_000
const LIMITE_BYTES_COMANDO_VERIFICACAO = 65_536
const EXTENSAO_TYPESCRIPT = /\.[cm]?tsx?$/i

export type OpcoesDoVerificadorDeProjeto = {
  readonly configuracao: ConfiguracaoDeVerificacao
  readonly executorDeComandos: ExecutorDeComandos
  readonly sistemaDeArquivos?: SistemaDeArquivos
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

function contarErrosNaSaidaDeVerificacao(saida: string, falhasDeComando: number): number {
  const errosTs = saida.match(/\berror TS\d+:/g)?.length ?? 0
  if (errosTs > 0) {
    return errosTs
  }
  const resumoFound = /Found (\d+) errors?/i.exec(saida)
  if (resumoFound?.[1]) {
    const n = Number.parseInt(resumoFound[1], 10)
    if (n > 0) return n
  }
  const errosBiome = saida.match(/^\s*×\s+/gm)?.length ?? 0
  return errosBiome > 0 ? errosBiome : falhasDeComando
}

async function localizarTsconfigMaisProximo(
  arquivos: SistemaDeArquivos,
  caminhoArquivo: string,
): Promise<string | undefined> {
  const partes = caminhoArquivo.replaceAll('\\', '/').replace(/^\.\//, '').split('/')
  partes.pop()
  for (let i = partes.length; i >= 0; i--) {
    const candidato = i === 0 ? 'tsconfig.json' : `${partes.slice(0, i).join('/')}/tsconfig.json`
    if (await arquivos.existe(candidato)) {
      return candidato
    }
  }
  return undefined
}

async function montarComandoTsc(arquivos: SistemaDeArquivos, tsconfig: string): Promise<string> {
  const pasta = tsconfig.includes('/') ? tsconfig.slice(0, tsconfig.lastIndexOf('/')) : ''
  const binLocal = pasta ? `${pasta}/node_modules/.bin/tsc` : 'node_modules/.bin/tsc'
  if (await arquivos.existe(binLocal)) {
    return `./${binLocal} --noEmit -p ${tsconfig}`
  }
  return `bunx --bun tsc --noEmit -p ${tsconfig}`
}

async function descobrirComandosAutomaticos(
  arquivos: SistemaDeArquivos | undefined,
  arquivosEditados: readonly string[],
): Promise<readonly string[]> {
  if (!arquivos) {
    return []
  }
  const tsconfigs = new Set<string>()
  for (const caminho of arquivosEditados) {
    if (!EXTENSAO_TYPESCRIPT.test(caminho)) {
      continue
    }
    const encontrado = await localizarTsconfigMaisProximo(arquivos, caminho)
    if (encontrado) {
      tsconfigs.add(encontrado)
    }
  }
  const comandos: string[] = []
  for (const tsconfig of tsconfigs) {
    comandos.push(await montarComandoTsc(arquivos, tsconfig))
  }
  return comandos
}

function formatarResumoDeFalha(totalErros: number): string {
  const unidade = totalErros === 1 ? 'erro' : 'erros'
  return `verificação: ${totalErros} ${unidade}`
}

export class VerificadorDeProjeto {
  constructor(private readonly opcoes: OpcoesDoVerificadorDeProjeto) {}

  get ativo(): boolean {
    const { configuracao, sistemaDeArquivos } = this.opcoes
    if (configuracao.quando !== 'apos_editar') {
      return false
    }
    return configuracao.comandos.length > 0 || sistemaDeArquivos !== undefined
  }

  get rodadasDeCorrecao(): number {
    return this.opcoes.configuracao.rodadasDeCorrecao
  }

  async verificar(
    contexto: ContextoDeExecucao,
    arquivosEditados: readonly string[] = [],
  ): Promise<ResultadoDaVerificacao> {
    const { configuracao, executorDeComandos, barramentoDeEventos } = this.opcoes
    const comandos =
      configuracao.comandos.length > 0
        ? configuracao.comandos
        : await descobrirComandosAutomaticos(this.opcoes.sistemaDeArquivos, arquivosEditados)
    if (comandos.length === 0) {
      return { passou: true, resumo: 'verificação passou', saidaTruncada: '', errosEncontrados: 0 }
    }
    barramentoDeEventos?.emitir({ tipo: 'FerramentaIniciada', nome: 'verificacao' })
    const falhas = await this.executarComandos(comandos, contexto, executorDeComandos)
    return this.finalizarResultado(falhas, barramentoDeEventos)
  }

  private async executarComandos(
    comandos: readonly string[],
    contexto: ContextoDeExecucao,
    executor: ExecutorDeComandos,
  ): Promise<readonly string[]> {
    const falhas: string[] = []
    for (const comando of comandos) {
      const execucao = await executor.executar({
        comando,
        diretorioDeTrabalho: contexto.raizDoProjeto,
        tempoLimiteMs: this.opcoes.configuracao.tempoLimiteMs,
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
    return falhas
  }

  private finalizarResultado(
    falhas: readonly string[],
    barramento?: BarramentoDeEventos,
  ): ResultadoDaVerificacao {
    const segredos = this.opcoes.segredos ?? []
    const passou = falhas.length === 0
    const bruto = falhas.join('\n\n')
    const errosEncontrados = passou ? 0 : contarErrosNaSaidaDeVerificacao(bruto, falhas.length)
    const resumo = passou ? 'verificação passou' : formatarResumoDeFalha(errosEncontrados)
    barramento?.emitir({
      tipo: 'FerramentaConcluida',
      nome: 'verificacao',
      sucesso: passou,
      ...(passou ? {} : { motivo: resumo }),
    })
    return { passou, resumo, saidaTruncada: truncarSaida(bruto, segredos), errosEncontrados }
  }
}
