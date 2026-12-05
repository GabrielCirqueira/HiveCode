import type { Mensagem } from '@hivecode/core'
import type { ItemDeConversa } from '@tui/estado/TiposDaInterface'

function converterMensagem(msg: Mensagem, gerarId: () => string): readonly ItemDeConversa[] {
  if (msg.papel === 'usuario') {
    return [{ id: gerarId(), tipo: 'usuario', texto: msg.conteudo }]
  }
  if (msg.papel !== 'assistente') {
    return []
  }
  const saida: ItemDeConversa[] = []
  const chamadas = msg.chamadasDeFerramenta ?? []
  if (chamadas.length > 0) {
    const nomes = chamadas.map((c) => c.nome).join(', ')
    saida.push({
      id: gerarId(),
      tipo: 'sistema',
      texto: `▸ Executou ${chamadas.length} ferramenta(s): ${nomes}`,
    })
  }
  if (msg.conteudo.trim().length > 0) {
    saida.push({ id: gerarId(), tipo: 'assistente', texto: msg.conteudo })
  }
  return saida
}

export function hidratarItensDaSessao(mensagens: readonly Mensagem[]): readonly ItemDeConversa[] {
  let indice = 1
  const gerarId = () => `hist-${indice++}`
  return mensagens.flatMap((msg) => converterMensagem(msg, gerarId))
}
