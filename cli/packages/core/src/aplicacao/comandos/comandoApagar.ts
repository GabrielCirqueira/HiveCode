import type { AcaoDeComandoDeBarra, ComandoDeBarra } from '@/dominio/comandos/ComandoDeBarra'

export const comandoApagar: ComandoDeBarra = {
  nome: 'apagar',
  descricao: 'Apaga a sessão atual do histórico (exige confirmação).',
  uso: '/apagar [confirmar]',
  async executar(argumentos: string): Promise<AcaoDeComandoDeBarra> {
    const arg = argumentos.trim().toLowerCase()
    const confirmado = arg === 'confirmar' || arg === 'sim' || arg === '--sim'
    if (!confirmado) {
      return {
        tipo: 'apagar_sessao',
        confirmado: false,
        texto: 'Confirme executando "/apagar confirmar" para remover a sessão atual.',
      }
    }
    return {
      tipo: 'apagar_sessao',
      confirmado: true,
      texto: 'Sessão atual removida. Nova sessão iniciada.',
    }
  },
}
