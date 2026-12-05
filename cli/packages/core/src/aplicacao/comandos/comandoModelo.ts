import type {
  AcaoDeComandoDeBarra,
  ComandoDeBarra,
  ContextoDeComandoDeBarra,
} from '@/dominio/comandos/ComandoDeBarra'

export const comandoModelo: ComandoDeBarra = {
  nome: 'modelo',
  descricao: 'Mostra ou troca o provedor e modelo ativos.',
  uso: '/modelo [provedorId] [modelo]',
  async executar(
    argumentos: string,
    contexto: ContextoDeComandoDeBarra,
  ): Promise<AcaoDeComandoDeBarra> {
    const estados = await contexto.listarEstadosDosProvedores()
    const partes = argumentos
      .trim()
      .split(/\s+/)
      .filter((item) => item.length > 0)
    const provedorAlvo = partes[0]
    if (!provedorAlvo) {
      if (estados.length === 0) {
        return { tipo: 'mensagem', texto: 'Nenhum provedor configurado em providers.json.' }
      }
      const linhas = estados.map(
        (item) =>
          `- ${item.provedorId}: ${item.modelo} (prioridade ${item.prioridade}, ${item.ligado ? 'ligado' : 'desligado'})`,
      )
      return {
        tipo: 'mensagem',
        texto: `Provedores e modelos configurados:\n${linhas.join('\n')}\nUse /modelo <provedorId> [modelo] para trocar.`,
      }
    }
    if (provedorAlvo === 'auto') {
      return {
        tipo: 'trocar_modelo',
        provedorId: 'auto',
        texto: 'Seleção automática de provedor restaurada.',
      }
    }
    const encontrado = estados.find((item) => item.provedorId === provedorAlvo)
    if (!encontrado) {
      const disponiveis = estados.map((item) => item.provedorId).join(', ') || 'nenhum'
      return {
        tipo: 'mensagem',
        texto: `Provedor "${provedorAlvo}" não encontrado. Disponíveis: ${disponiveis}.`,
      }
    }
    const novoModelo = partes[1]
    const modeloFinal = novoModelo ?? encontrado.modelo
    return {
      tipo: 'trocar_modelo',
      provedorId: encontrado.provedorId,
      ...(novoModelo !== undefined ? { modelo: novoModelo } : {}),
      texto: `Modelo alterado para ${encontrado.provedorId} (${modeloFinal}).`,
    }
  },
}
