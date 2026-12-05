import type { ChamadaDeFerramenta } from '@/dominio/conversa/ChamadaDeFerramenta'
import type { DefinicaoDeFerramenta, PedidoDeConversa } from '@/dominio/conversa/Conversa'
import type { Mensagem, PapelDaMensagem } from '@/dominio/conversa/Mensagem'

const MAPA_DE_PAPEIS: Readonly<Record<PapelDaMensagem, string>> = {
  sistema: 'system',
  usuario: 'user',
  assistente: 'assistant',
  ferramenta: 'tool',
}

function formatarChamadaOpenAi(
  chamada: ChamadaDeFerramenta,
  incluirMetadados: boolean,
): Record<string, unknown> {
  const base: Record<string, unknown> = {
    id: chamada.id,
    type: 'function',
    function: {
      name: chamada.nome,
      arguments: JSON.stringify(chamada.argumentos),
    },
  }
  if (incluirMetadados && chamada.metadadosDoProvedor !== undefined) {
    base.extra_content = chamada.metadadosDoProvedor
  }
  return base
}

function formatarMensagemOpenAi(
  mensagem: Mensagem,
  provedorDestinoId?: string,
): Record<string, unknown> {
  const base: Record<string, unknown> = {
    role: MAPA_DE_PAPEIS[mensagem.papel],
    content: mensagem.conteudo,
  }
  if (mensagem.chamadaId !== undefined) {
    base.tool_call_id = mensagem.chamadaId
  }
  if (mensagem.chamadasDeFerramenta && mensagem.chamadasDeFerramenta.length > 0) {
    const mesmoProvedor =
      provedorDestinoId !== undefined && mensagem.provedorId === provedorDestinoId
    base.tool_calls = mensagem.chamadasDeFerramenta.map((chamada) =>
      formatarChamadaOpenAi(chamada, mesmoProvedor),
    )
  }
  return base
}

function formatarFerramentaOpenAi(ferramenta: DefinicaoDeFerramenta): Record<string, unknown> {
  return {
    type: 'function',
    function: {
      name: ferramenta.nome,
      description: ferramenta.descricao,
      parameters: ferramenta.parametrosJson,
    },
  }
}

export function formatarPedidoOpenAi(
  modelo: string,
  pedido: PedidoDeConversa,
  usarStream: boolean,
  provedorDestinoId?: string,
): Record<string, unknown> {
  const corpo: Record<string, unknown> = {
    model: modelo,
    messages: pedido.mensagens.map((mensagem) =>
      formatarMensagemOpenAi(mensagem, provedorDestinoId),
    ),
    stream: usarStream,
  }
  if (pedido.ferramentas && pedido.ferramentas.length > 0) {
    corpo.tools = pedido.ferramentas.map(formatarFerramentaOpenAi)
  }
  return corpo
}
