import type { DefinicaoDeFerramenta, PedidoDeConversa } from '@/dominio/conversa/Conversa'
import type { Mensagem } from '@/dominio/conversa/Mensagem'

const CARACTERES_POR_TOKEN = 4
const CUSTO_BASE_POR_MENSAGEM = 4
const MARGEM_DE_SEGURANCA_DO_PEDIDO = 1.1

function estimarTokensDaMensagem(mensagem: Mensagem): number {
  let caracteres = mensagem.conteudo.length
  if (mensagem.chamadasDeFerramenta) {
    for (const chamada of mensagem.chamadasDeFerramenta) {
      caracteres += chamada.nome.length + JSON.stringify(chamada.argumentos).length
    }
  }
  return CUSTO_BASE_POR_MENSAGEM + Math.ceil(caracteres / CARACTERES_POR_TOKEN)
}

function estimarTokensDasFerramentas(
  ferramentas: readonly DefinicaoDeFerramenta[] | undefined,
): number {
  if (!ferramentas || ferramentas.length === 0) {
    return 0
  }
  let caracteres = 0
  for (const ferramenta of ferramentas) {
    caracteres +=
      ferramenta.nome.length +
      ferramenta.descricao.length +
      JSON.stringify(ferramenta.parametrosJson).length
  }
  return Math.ceil(caracteres / CARACTERES_POR_TOKEN)
}

export function estimarTokensDoHistorico(mensagens: readonly Mensagem[]): number {
  let total = 0
  for (const mensagem of mensagens) {
    total += estimarTokensDaMensagem(mensagem)
  }
  return total
}

export function estimarTokensDoPedido(pedido: PedidoDeConversa): number {
  const base =
    estimarTokensDoHistorico(pedido.mensagens) + estimarTokensDasFerramentas(pedido.ferramentas)
  return Math.ceil(base * MARGEM_DE_SEGURANCA_DO_PEDIDO)
}
