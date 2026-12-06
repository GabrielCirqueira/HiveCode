import type { AcaoDeComandoDeBarra, ComandoDeBarra } from '@/dominio/comandos/ComandoDeBarra'

export const comandoPrivado: ComandoDeBarra = {
  nome: 'privado',
  descricao: 'Desliga o envio desta sessão para a web',
  uso: '/privado',
  async executar(_argumentos, contexto): Promise<AcaoDeComandoDeBarra> {
    contexto.marcarSessaoPrivada?.(contexto.sessaoAtualId)
    return {
      tipo: 'mensagem',
      texto: 'Esta sessão ficou privada e não será enviada para a web.',
    }
  },
}
