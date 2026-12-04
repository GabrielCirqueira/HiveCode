import type {
  AcaoDeComandoDeBarra,
  ComandoDeBarra,
  ContextoDeComandoDeBarra,
} from '@/dominio/comandos/ComandoDeBarra'

export const comandoSessoes: ComandoDeBarra = {
  nome: 'sessoes',
  descricao: 'Lista sessões salvas ou retoma uma sessão pelo ID.',
  uso: '/sessoes [id]',
  async executar(
    argumentos: string,
    contexto: ContextoDeComandoDeBarra,
  ): Promise<AcaoDeComandoDeBarra> {
    const sessaoAlvo = argumentos.trim()
    if (sessaoAlvo.length > 0) {
      const existe = await contexto.existeSessao(sessaoAlvo)
      if (!existe) {
        return {
          tipo: 'mensagem',
          texto: `Sessão "${sessaoAlvo}" não encontrada. Use /sessoes para listar os IDs disponíveis.`,
        }
      }
      return {
        tipo: 'retomar_sessao',
        sessaoId: sessaoAlvo,
        texto: `Retomando sessão "${sessaoAlvo}".`,
      }
    }
    const sessoes = await contexto.listarSessoes()
    if (sessoes.length === 0) {
      return { tipo: 'mensagem', texto: 'Nenhuma sessão salva encontrada.' }
    }
    const linhas = sessoes.map((item) => {
      const marcador = item.id === contexto.sessaoAtualId ? ' (atual)' : ''
      return `- ${item.id}${marcador}: ${item.titulo} (${item.quantidadeDeMensagens} msgs, ${item.atualizadaEmUtc})`
    })
    return {
      tipo: 'mensagem',
      texto: `Sessões salvas:\n${linhas.join('\n')}\nUse /sessoes <id> para retomar.`,
    }
  },
}
