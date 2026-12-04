import { appendFileSync, existsSync, mkdirSync, renameSync, statSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import {
  deveRegistrarNivel,
  type EntradaDeLog,
  type NivelDeLog,
  sanitizarEntradaDeLog,
} from '../../../dominio/eventos/Log'
import type { RegistradorDeLogs } from '../../../portas/observabilidade/RegistradorDeLogs'
import type { ResolvedorDeChaves } from '../../../portas/provedores/ResolvedorDeChaves'
import type { Relogio } from '../../../portas/sistema/Relogio'

const TAMANHO_MAXIMO_PADRAO_BYTES = 1_048_576
const MAXIMO_PADRAO_DE_ARQUIVOS = 5
const PREFIXO_PADRAO_DE_LOG = 'hivecode'

export type OpcoesDoRegistradorDeLogs = {
  readonly diretorioDeLogs: string
  readonly relogio: Relogio
  readonly nivelMinimo?: NivelDeLog
  readonly sessaoId?: string
  readonly resolvedorDeChaves?: ResolvedorDeChaves
  readonly tamanhoMaximoEmBytes?: number
  readonly maximoDeArquivos?: number
  readonly prefixoDoArquivo?: string
  readonly aoFalhar?: (erro: unknown) => void
}

function rotacionarArquivosDeLog(
  diretorioDeLogs: string,
  prefixo: string,
  maximoDeArquivos: number,
): void {
  const ultimoIndice = Math.max(1, maximoDeArquivos - 1)
  const maisAntigo = join(diretorioDeLogs, `${prefixo}.${ultimoIndice}.log`)
  if (existsSync(maisAntigo)) {
    unlinkSync(maisAntigo)
  }
  for (let indice = ultimoIndice - 1; indice >= 1; indice--) {
    const origem = join(diretorioDeLogs, `${prefixo}.${indice}.log`)
    const destino = join(diretorioDeLogs, `${prefixo}.${indice + 1}.log`)
    if (existsSync(origem)) {
      renameSync(origem, destino)
    }
  }
  const ativo = join(diretorioDeLogs, `${prefixo}.log`)
  if (existsSync(ativo)) {
    if (maximoDeArquivos <= 1) {
      unlinkSync(ativo)
      return
    }
    renameSync(ativo, join(diretorioDeLogs, `${prefixo}.1.log`))
  }
}

export class RegistradorDeLogsEmArquivo implements RegistradorDeLogs {
  private readonly diretorioDeLogs: string
  private readonly relogio: Relogio
  private readonly nivelMinimo: NivelDeLog
  private readonly sessaoId: string
  private readonly resolvedorDeChaves: ResolvedorDeChaves | undefined
  private readonly tamanhoMaximoEmBytes: number
  private readonly maximoDeArquivos: number
  private readonly prefixoDoArquivo: string
  private readonly aoFalhar: ((erro: unknown) => void) | undefined

  constructor(opcoes: OpcoesDoRegistradorDeLogs) {
    this.diretorioDeLogs = opcoes.diretorioDeLogs
    this.relogio = opcoes.relogio
    this.nivelMinimo = opcoes.nivelMinimo ?? 'info'
    this.sessaoId = opcoes.sessaoId ?? 'sistema'
    this.resolvedorDeChaves = opcoes.resolvedorDeChaves
    this.tamanhoMaximoEmBytes = Math.max(
      128,
      opcoes.tamanhoMaximoEmBytes ?? TAMANHO_MAXIMO_PADRAO_BYTES,
    )
    this.maximoDeArquivos = Math.max(1, opcoes.maximoDeArquivos ?? MAXIMO_PADRAO_DE_ARQUIVOS)
    this.prefixoDoArquivo = opcoes.prefixoDoArquivo ?? PREFIXO_PADRAO_DE_LOG
    this.aoFalhar = opcoes.aoFalhar
  }

  registrar(
    nivel: NivelDeLog,
    mensagem: string,
    contexto?: Readonly<Record<string, unknown>>,
  ): void {
    if (!deveRegistrarNivel(nivel, this.nivelMinimo)) {
      return
    }
    const base: EntradaDeLog = {
      nivel,
      ocorridoEmUtc: this.relogio.agoraEmIsoUtc(),
      sessaoId: this.sessaoId,
      mensagem,
    }
    const entrada = contexto !== undefined ? { ...base, contexto } : base
    const segredos = this.resolvedorDeChaves?.listarSegredosConhecidos() ?? []
    const segura = sanitizarEntradaDeLog(entrada, segredos)
    const linha = `${JSON.stringify(segura)}\n`
    this.gravarLinhaComRotacao(linha)
  }

  comSessao(sessaoId: string): RegistradorDeLogs {
    return new RegistradorDeLogsEmArquivo({
      diretorioDeLogs: this.diretorioDeLogs,
      relogio: this.relogio,
      nivelMinimo: this.nivelMinimo,
      sessaoId,
      tamanhoMaximoEmBytes: this.tamanhoMaximoEmBytes,
      maximoDeArquivos: this.maximoDeArquivos,
      prefixoDoArquivo: this.prefixoDoArquivo,
      ...(this.resolvedorDeChaves ? { resolvedorDeChaves: this.resolvedorDeChaves } : {}),
      ...(this.aoFalhar ? { aoFalhar: this.aoFalhar } : {}),
    })
  }

  private gravarLinhaComRotacao(linha: string): void {
    try {
      mkdirSync(this.diretorioDeLogs, { recursive: true })
      const caminhoAtivo = join(this.diretorioDeLogs, `${this.prefixoDoArquivo}.log`)
      const bytesDaLinha = Buffer.byteLength(linha, 'utf8')
      if (existsSync(caminhoAtivo)) {
        const tamanhoAtual = statSync(caminhoAtivo).size
        if (tamanhoAtual + bytesDaLinha > this.tamanhoMaximoEmBytes) {
          rotacionarArquivosDeLog(
            this.diretorioDeLogs,
            this.prefixoDoArquivo,
            this.maximoDeArquivos,
          )
        }
      }
      appendFileSync(caminhoAtivo, linha, 'utf8')
    } catch (erro) {
      this.aoFalhar?.(erro)
    }
  }
}
