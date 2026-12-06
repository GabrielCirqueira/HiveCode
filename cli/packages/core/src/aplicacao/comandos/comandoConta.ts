import type { ComandoDeBarra } from '@/dominio/comandos/ComandoDeBarra'

export const comandoConta: ComandoDeBarra = {
  nome: 'conta',
  descricao: 'Mostra o status da conta web vinculada e o perfil ativo',
  uso: '/conta',
  async executar(_argumentos, contexto) {
    if (!contexto.obterStatusDaConta) {
      return {
        tipo: 'mensagem',
        texto: 'Nenhuma conta vinculada nesta sessão. Execute "hivecode login" no terminal.',
      }
    }
    return { tipo: 'mensagem', texto: await contexto.obterStatusDaConta() }
  },
}
