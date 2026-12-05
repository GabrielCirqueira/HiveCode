import { type ChildProcessByStdio, spawn } from 'node:child_process'
import type { Readable } from 'node:stream'
import type {
  OpcoesDeExecucaoDeComando,
  ResultadoDeComando,
} from '@/dominio/ferramentas/ContextoDeExecucao'
import type { ExecutorDeComandos } from '@/portas/sistema/ExecutorDeComandos'

const ATRASO_SIGKILL_EM_MS = 200
const CODIGO_SAIDA_INTERROMPIDO = 130

type ProcessoFilho = ChildProcessByStdio<null, Readable, Readable>

type ColetorDeSaida = {
  readonly texto: () => string
  readonly foiTruncado: () => boolean
}

function comandoParaShell(comando: string): readonly [string, readonly string[]] {
  if (process.platform === 'win32') {
    return ['cmd', ['/c', comando]]
  }
  return ['sh', ['-c', comando]]
}

function anexarColetor(fluxo: Readable, limiteEmBytes: number): ColetorDeSaida {
  const partes: Buffer[] = []
  let bytesAcumulados = 0
  let truncado = false
  fluxo.on('data', (pedaco: Buffer | string) => {
    const buffer = typeof pedaco === 'string' ? Buffer.from(pedaco) : pedaco
    const restante = limiteEmBytes - bytesAcumulados
    if (restante <= 0) {
      truncado = true
      return
    }
    if (buffer.byteLength > restante) {
      partes.push(buffer.subarray(0, restante))
      bytesAcumulados += restante
      truncado = true
      return
    }
    partes.push(buffer)
    bytesAcumulados += buffer.byteLength
  })
  return {
    texto: () => Buffer.concat(partes, bytesAcumulados).toString('utf8'),
    foiTruncado: () => truncado,
  }
}

function enviarSinalAoGrupo(processo: ProcessoFilho, sinal: NodeJS.Signals): void {
  const pid = processo.pid
  if (pid === undefined) {
    return
  }
  try {
    if (process.platform !== 'win32') {
      process.kill(-pid, sinal)
      return
    }
    processo.kill(sinal)
  } catch {
    return
  }
}

function encerrarArvoreDeProcessos(processo: ProcessoFilho): ReturnType<typeof setTimeout> {
  enviarSinalAoGrupo(processo, 'SIGTERM')
  return setTimeout(() => {
    enviarSinalAoGrupo(processo, 'SIGKILL')
  }, ATRASO_SIGKILL_EM_MS)
}

export class ExecutorDeComandosLocal implements ExecutorDeComandos {
  constructor(private readonly ambientePadrao?: Readonly<Record<string, string>>) {}

  async executar(opcoes: OpcoesDeExecucaoDeComando): Promise<ResultadoDeComando> {
    if (opcoes.sinalDeCancelamento?.aborted) {
      return {
        codigoDeSaida: CODIGO_SAIDA_INTERROMPIDO,
        saidaPadrao: '',
        saidaDeErro: '',
        foiTruncado: false,
        expirouTempoLimite: false,
      }
    }
    const [executavel, argumentos] = comandoParaShell(opcoes.comando)
    const ambiente = opcoes.ambiente ?? this.ambientePadrao
    const processo = spawn(executavel, [...argumentos], {
      cwd: opcoes.diretorioDeTrabalho,
      detached: process.platform !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
      ...(ambiente !== undefined ? { env: { ...ambiente } } : {}),
    })
    return await this.aguardarEncerramento(processo, opcoes)
  }

  private aguardarEncerramento(
    processo: ProcessoFilho,
    opcoes: OpcoesDeExecucaoDeComando,
  ): Promise<ResultadoDeComando> {
    const padrao = anexarColetor(processo.stdout, opcoes.limiteDeSaidaEmBytes)
    const erro = anexarColetor(processo.stderr, opcoes.limiteDeSaidaEmBytes)
    let expirouTempoLimite = false
    let temporizadorKill: ReturnType<typeof setTimeout> | undefined

    return new Promise((resolver) => {
      const finalizar = (codigoDeSaida: number) => {
        clearTimeout(temporizadorLimite)
        if (temporizadorKill !== undefined) {
          clearTimeout(temporizadorKill)
        }
        opcoes.sinalDeCancelamento?.removeEventListener('abort', aoCancelar)
        resolver({
          codigoDeSaida,
          saidaPadrao: padrao.texto(),
          saidaDeErro: erro.texto(),
          foiTruncado: padrao.foiTruncado() || erro.foiTruncado(),
          expirouTempoLimite,
        })
      }
      const temporizadorLimite = setTimeout(() => {
        expirouTempoLimite = true
        temporizadorKill = encerrarArvoreDeProcessos(processo)
      }, opcoes.tempoLimiteMs)
      const aoCancelar = () => {
        temporizadorKill = encerrarArvoreDeProcessos(processo)
      }
      opcoes.sinalDeCancelamento?.addEventListener('abort', aoCancelar, { once: true })
      processo.once('error', () => finalizar(1))
      processo.once('close', (codigo) => finalizar(codigo ?? CODIGO_SAIDA_INTERROMPIDO))
    })
  }
}
