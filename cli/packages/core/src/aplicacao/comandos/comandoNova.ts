import type { AcaoDeComandoDeBarra, ComandoDeBarra } from '@/dominio/comandos/ComandoDeBarra'

export const comandoNova: ComandoDeBarra = {
  nome: 'nova',
  descricao: 'Inicia uma nova sessão limpa.',
  uso: '/nova',
  async executar(): Promise<AcaoDeComandoDeBarra> {
    return {
      tipo: 'nova_sessao',
      texto: 'Nova sessão iniciada.',
    }
  },
}
