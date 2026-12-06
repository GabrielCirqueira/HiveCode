import { redigirRegistro } from '@/dominio/seguranca/redigirRegistro'
import type { RegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'
import type { EstadoDaSincronizacaoWeb } from '@/dominio/sincronizacao/EstadoDaSincronizacaoWeb'
import type { RepositorioDeJournal } from '@/portas/sessao/RepositorioDeJournal'
import type { ClienteDeIngestaoDeSessao } from '@/portas/sincronizacao/ClienteDeIngestaoDeSessao'
import type { RepositorioDeOffset } from '@/portas/sincronizacao/RepositorioDeOffset'

const TAMANHO_DO_LOTE = 50
const ATRASO_INICIAL_MS = 2_000
const ATRASO_MAXIMO_MS = 60_000

export type CredencialDeEnvio = {
  readonly urlServidor: string
  readonly credencial: string
}

export type DependenciasDoSincronizador = {
  readonly journal: RepositorioDeJournal
  readonly offsets: RepositorioDeOffset
  readonly cliente: ClienteDeIngestaoDeSessao
  readonly obterCredencial: () => CredencialDeEnvio | undefined
  readonly sincronizacaoLigada: () => boolean
  readonly agora: () => number
  readonly aoMudarEstado?: (estado: EstadoDaSincronizacaoWeb) => void
}

export class SincronizadorDeSessao {
  private estado: EstadoDaSincronizacaoWeb = 'em_dia'
  private proximaTentativaEm = 0
  private atrasoMs = ATRASO_INICIAL_MS
  private readonly privadas = new Set<string>()
  private readonly deps: DependenciasDoSincronizador

  constructor(deps: DependenciasDoSincronizador) {
    this.deps = deps
  }

  estadoAtual(): EstadoDaSincronizacaoWeb {
    return this.estado
  }

  marcarPrivada(idDaSessao: string): void {
    this.privadas.add(idDaSessao)
  }

  async tentar(idDaSessao: string): Promise<void> {
    if (!this.deps.sincronizacaoLigada()) {
      this.definir('desligada')
      return
    }
    if (this.privadas.has(idDaSessao) || this.deps.agora() < this.proximaTentativaEm) {
      return
    }
    const credencial = this.deps.obterCredencial()
    if (!credencial) {
      this.definir('desligada')
      return
    }
    await this.enviar(idDaSessao, credencial)
  }

  async encerrar(idDaSessao: string): Promise<void> {
    if (this.privadas.has(idDaSessao) || !this.deps.sincronizacaoLigada()) {
      return
    }
    this.proximaTentativaEm = 0
    for (let vez = 0; vez < 5; vez += 1) {
      await this.tentar(idDaSessao)
      if (this.estado !== 'enviando') {
        break
      }
    }
    const credencial = this.deps.obterCredencial()
    if (!credencial || this.estado === 'offline') {
      return
    }
    await this.deps.cliente.atualizarMetadados({
      ...credencial,
      idLocal: idDaSessao,
      encerradaEm: new Date(this.deps.agora()).toISOString(),
    })
  }

  private async enviar(idDaSessao: string, credencial: CredencialDeEnvio): Promise<void> {
    const pendentes = await this.pendentes(idDaSessao)
    if (pendentes.length === 0) {
      this.atrasoMs = ATRASO_INICIAL_MS
      this.definir('em_dia')
      return
    }
    this.definir('enviando')
    try {
      const resultado = await this.deps.cliente.enviarLote({
        ...credencial,
        idLocal: idDaSessao,
        registros: pendentes.map((registro) => redigirRegistro(registro).registro),
      })
      this.deps.offsets.gravar(idDaSessao, resultado.ultimaSequencia)
      this.atrasoMs = ATRASO_INICIAL_MS
      this.proximaTentativaEm = 0
      this.definir(pendentes.length >= TAMANHO_DO_LOTE ? 'enviando' : 'em_dia')
    } catch {
      this.proximaTentativaEm = this.deps.agora() + this.atrasoMs
      this.atrasoMs = Math.min(this.atrasoMs * 2, ATRASO_MAXIMO_MS)
      this.definir('offline')
    }
  }

  private async pendentes(idDaSessao: string): Promise<RegistroDeSessao[]> {
    const offset = this.deps.offsets.ler(idDaSessao)
    const encontrados: RegistroDeSessao[] = []
    await this.deps.journal.lerLinhas(idDaSessao, (linha) => {
      if (encontrados.length >= TAMANHO_DO_LOTE) {
        return
      }
      const registro = lerRegistro(linha)
      if (registro && registro.sequencia > offset) {
        encontrados.push(registro)
      }
    })
    return encontrados
  }

  private definir(estado: EstadoDaSincronizacaoWeb): void {
    this.estado = estado
    this.deps.aoMudarEstado?.(estado)
  }
}

function lerRegistro(linha: string): RegistroDeSessao | undefined {
  try {
    const valor = JSON.parse(linha) as RegistroDeSessao
    return typeof valor.sequencia === 'number' ? valor : undefined
  } catch {
    return undefined
  }
}
