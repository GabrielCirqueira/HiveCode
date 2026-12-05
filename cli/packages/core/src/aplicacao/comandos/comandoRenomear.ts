import type { AcaoDeComandoDeBarra, ComandoDeBarra } from '@/dominio/comandos/ComandoDeBarra'

export const comandoRenomear: ComandoDeBarra = {
  nome: 'renomear',
  descricao: 'Renomeia a sessão atual.',
  uso: '/renomear <titulo>',
  async executar(argumentos: string): Promise<AcaoDeComandoDeBarra> {
    const titulo = argumentos.trim()
    if (titulo.length === 0) {
      return { tipo: 'mensagem', texto: 'Uso: /renomear <novo título>' }
    }
    return { tipo: 'renomear_sessao', titulo, texto: `Sessão renomeada para "${titulo}".` }
  },
}
