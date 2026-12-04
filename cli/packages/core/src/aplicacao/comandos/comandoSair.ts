import type { AcaoDeComandoDeBarra, ComandoDeBarra } from '@/dominio/comandos/ComandoDeBarra'

export const comandoSair: ComandoDeBarra = {
  nome: 'sair',
  descricao: 'Encerra o Hivecode.',
  uso: '/sair',
  async executar(): Promise<AcaoDeComandoDeBarra> {
    return {
      tipo: 'encerrar',
      texto: 'Encerrando o Hivecode.',
    }
  },
}
