import type { AcaoDeComandoDeBarra, ComandoDeBarra } from '@/dominio/comandos/ComandoDeBarra'

export const comandoLimpar: ComandoDeBarra = {
  nome: 'limpar',
  descricao: 'Limpa o contexto da conversa atual.',
  uso: '/limpar',
  async executar(): Promise<AcaoDeComandoDeBarra> {
    return {
      tipo: 'limpar_contexto',
      texto: 'Contexto da conversa limpo.',
    }
  },
}
