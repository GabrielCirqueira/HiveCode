import { gzipSync } from 'node:zlib'
import { ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
import {
  EsquemaRespostaIngestao,
  EsquemaRespostaMetadados,
} from '@/infra/servidor/esquemas/esquemasDoServidor'
import {
  executarRequisicaoJson,
  type FuncaoHttpDoServidor,
} from '@/infra/servidor/executarRequisicaoJson'
import type {
  ClienteDeIngestaoDeSessao,
  PedidoDeLoteDeSessao,
  PedidoDeMetadadosDeSessao,
  ResultadoDoLoteDeSessao,
} from '@/portas/sincronizacao/ClienteDeIngestaoDeSessao'

const LIMIAR_DE_GZIP = 32_768

export class ClienteDeIngestaoHttp implements ClienteDeIngestaoDeSessao {
  constructor(
    private readonly versaoDoCli: string,
    private readonly buscarHttp: FuncaoHttpDoServidor = (url, init) => fetch(url, init),
  ) {}

  async enviarLote(pedido: PedidoDeLoteDeSessao): Promise<ResultadoDoLoteDeSessao> {
    const json = JSON.stringify(pedido.registros)
    const compactar = json.length >= LIMIAR_DE_GZIP
    const corpo = await executarRequisicaoJson(urlDeEventos(pedido), {
      metodo: 'POST',
      versaoDoCli: this.versaoDoCli,
      timeoutMs: 20_000,
      buscarHttp: this.buscarHttp,
      credencial: pedido.credencial,
      corpoBinario: compactar ? gzipSync(json) : json,
      ...(compactar ? { codificacaoDeConteudo: 'gzip' } : {}),
    })
    const validado = EsquemaRespostaIngestao.safeParse(corpo.dados)
    if (!validado.success) {
      throw new ErroDeServidorWeb('Resposta de ingestão inválida.', 'resposta_invalida')
    }
    return validado.data.data
  }

  async atualizarMetadados(pedido: PedidoDeMetadadosDeSessao): Promise<{ readonly uuid: string }> {
    const corpo = await executarRequisicaoJson(
      `${pedido.urlServidor}/api/v1/dispositivo/sessoes/${pedido.idLocal}`,
      {
        metodo: 'PUT',
        versaoDoCli: this.versaoDoCli,
        timeoutMs: 20_000,
        buscarHttp: this.buscarHttp,
        credencial: pedido.credencial,
        corpo: corpoDeMetadados(pedido),
      },
    )
    const validado = EsquemaRespostaMetadados.safeParse(corpo.dados)
    if (!validado.success) {
      throw new ErroDeServidorWeb('Resposta de metadados inválida.', 'resposta_invalida')
    }
    return { uuid: validado.data.data.uuid }
  }
}

function corpoDeMetadados(pedido: PedidoDeMetadadosDeSessao): Record<string, string> {
  return {
    ...(pedido.titulo !== undefined ? { titulo: pedido.titulo } : {}),
    ...(pedido.encerradaEm !== undefined ? { encerradaEm: pedido.encerradaEm } : {}),
    ...(pedido.origem !== undefined ? { origem: pedido.origem } : {}),
    estado: pedido.origem === 'relatorio' ? 'relatada' : pedido.encerradaEm ? 'encerrada' : 'ativa',
  }
}

function urlDeEventos(pedido: PedidoDeLoteDeSessao): string {
  return `${pedido.urlServidor}/api/v1/dispositivo/sessoes/${pedido.idLocal}/eventos`
}
