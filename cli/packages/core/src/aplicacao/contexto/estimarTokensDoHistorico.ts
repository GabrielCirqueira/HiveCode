import type { Mensagem } from '@/dominio/conversa/Mensagem'

const CARACTERES_POR_TOKEN = 4
const CUSTO_BASE_POR_MENSAGEM = 4

export function estimarTokensDaMensagem(mensagem: Mensagem): number {
  let caracteres = mensagem.conteudo.length
  if (mensagem.chamadasDeFerramenta) {
    for (const chamada of mensagem.chamadasDeFerramenta) {
      caracteres += chamada.nome.length + JSON.stringify(chamada.argumentos).length
    }
  }
  return CUSTO_BASE_POR_MENSAGEM + Math.ceil(caracteres / CARACTERES_POR_TOKEN)
}

export function estimarTokensDoHistorico(mensagens: readonly Mensagem[]): number {
  let total = 0
  for (const mensagem of mensagens) {
    total += estimarTokensDaMensagem(mensagem)
  }
  return total
}
