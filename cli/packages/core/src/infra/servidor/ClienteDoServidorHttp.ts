import type {
  PedidoDePareamento,
  RespostaDeDispositivoAtual,
  RespostaDeSaudeWeb,
  ResultadoDeConfiguracaoWeb,
  ResultadoDePareamento,
} from '@/dominio/conta/CredencialDeDispositivo'
import { ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
import {
  EsquemaRespostaConfiguracao,
  EsquemaRespostaDispositivoEu,
  EsquemaRespostaParear,
  EsquemaRespostaSaude,
  preferenciasSincronizadas,
} from '@/infra/servidor/esquemas/esquemasDoServidor'
import {
  executarRequisicaoJson,
  type FuncaoHttpDoServidor,
} from '@/infra/servidor/executarRequisicaoJson'
import type { ClienteDoServidorWeb } from '@/portas/conta/ClienteDoServidorWeb'

export type OpcoesDoClienteDoServidorHttp = {
  readonly versaoDoCli: string
  readonly timeoutMs?: number
  readonly buscarHttp?: FuncaoHttpDoServidor
}

const TIMEOUT_PADRAO_MS = 8_000

export class ClienteDoServidorHttp implements ClienteDoServidorWeb {
  private readonly versaoDoCli: string
  private readonly timeoutMs: number
  private readonly buscarHttp: FuncaoHttpDoServidor

  constructor(opcoes: OpcoesDoClienteDoServidorHttp) {
    this.versaoDoCli = opcoes.versaoDoCli
    this.timeoutMs = opcoes.timeoutMs ?? TIMEOUT_PADRAO_MS
    this.buscarHttp = opcoes.buscarHttp ?? ((url, init) => fetch(url, init))
  }

  async consultarSaude(urlServidor: string): Promise<RespostaDeSaudeWeb> {
    const corpo = await this.enviar(`${urlServidor}/api/v1/saude`, 'GET')
    const validado = EsquemaRespostaSaude.safeParse(corpo.dados)
    if (!validado.success) {
      throw new ErroDeServidorWeb('Resposta de saúde do servidor inválida.', 'resposta_invalida')
    }
    const d = validado.data.data
    return {
      versao: d.versao,
      ambiente: d.ambiente,
      apiVersao: d.apiVersao,
      ...(d.versaoMinimaCli !== undefined ? { versaoMinimaCli: d.versaoMinimaCli } : {}),
      ...(d.agoraUtc !== undefined ? { agoraUtc: d.agoraUtc } : {}),
    }
  }

  async parear(urlServidor: string, pedido: PedidoDePareamento): Promise<ResultadoDePareamento> {
    const corpo = await this.enviar(`${urlServidor}/api/v1/dispositivo/parear`, 'POST', {
      corpo: pedido,
    })
    const validado = EsquemaRespostaParear.safeParse(corpo.dados)
    if (!validado.success) {
      throw new ErroDeServidorWeb(
        'Resposta de pareamento do servidor inválida.',
        'resposta_invalida',
      )
    }
    const d = validado.data.data
    return {
      credencial: d.credencial,
      email: d.email,
      dispositivoUuid: d.dispositivo.uuid,
      nomeDispositivo: d.dispositivo.nome,
    }
  }

  async consultarDispositivoAtual(
    urlServidor: string,
    credencial: string,
  ): Promise<RespostaDeDispositivoAtual> {
    const corpo = await this.enviar(`${urlServidor}/api/v1/dispositivo/eu`, 'GET', { credencial })
    const validado = EsquemaRespostaDispositivoEu.safeParse(corpo.dados)
    if (!validado.success) {
      throw new ErroDeServidorWeb('Resposta de dispositivo inválida.', 'resposta_invalida')
    }
    const { dispositivo, conta } = validado.data.data
    return {
      dispositivoUuid: dispositivo.uuid,
      nomeDispositivo: dispositivo.nome,
      sistema: dispositivo.sistema,
      versaoDoCli: dispositivo.versaoDoCli,
      email: conta.email,
      nomeConta: conta.nome,
    }
  }

  async revogarDispositivoAtual(urlServidor: string, credencial: string): Promise<void> {
    await this.enviar(`${urlServidor}/api/v1/dispositivo/sair`, 'POST', { credencial })
  }

  async baixarConfiguracao(
    urlServidor: string,
    credencial: string,
    etagAnterior?: string,
  ): Promise<ResultadoDeConfiguracaoWeb> {
    const corpo = await this.enviar(`${urlServidor}/api/v1/dispositivo/configuracao`, 'GET', {
      credencial,
      ...(etagAnterior ? { etagAnterior } : {}),
    })
    if (corpo.status === 304) {
      return { tipo: 'sem_mudanca', ...(corpo.etag ? { etag: corpo.etag } : {}) }
    }
    const validado = EsquemaRespostaConfiguracao.safeParse(corpo.dados)
    if (!validado.success) {
      throw new ErroDeServidorWeb(
        'Configuração devolvida pelo servidor inválida.',
        'resposta_invalida',
      )
    }
    return {
      tipo: 'atualizada',
      versao: validado.data.data.versao,
      ...(corpo.etag ? { etag: corpo.etag } : {}),
      provedores: validado.data.data.provedores.map((p) => ({
        slug: p.slug,
        urlBase: p.urlBase,
        formato: p.formato,
        modelo: p.modelo,
        chave: p.chave,
        prioridade: p.prioridade,
        ligado: p.ligado,
        privacidade: p.privacidade,
        suportaFerramentas: p.suportaFerramentas,
        ...(p.contexto !== undefined ? { contexto: p.contexto } : {}),
      })),
      ...(validado.data.data.preferencias !== undefined
        ? { preferencias: preferenciasSincronizadas(validado.data.data.preferencias) }
        : {}),
    }
  }

  private async enviar(
    url: string,
    metodo: 'GET' | 'POST',
    extras: {
      readonly credencial?: string
      readonly corpo?: unknown
      readonly etagAnterior?: string
    } = {},
  ) {
    return await executarRequisicaoJson(url, {
      metodo,
      versaoDoCli: this.versaoDoCli,
      timeoutMs: this.timeoutMs,
      buscarHttp: this.buscarHttp,
      ...extras,
    })
  }
}
