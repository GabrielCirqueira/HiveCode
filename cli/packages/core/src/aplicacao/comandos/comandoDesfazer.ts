import type {
  AcaoDeComandoDeBarra,
  ComandoDeBarra,
  ContextoDeComandoDeBarra,
} from '@/dominio/comandos/ComandoDeBarra'

export const comandoDesfazer: ComandoDeBarra = {
  nome: 'desfazer',
  descricao: 'Reverte a última alteração de arquivo desta sessão.',
  uso: '/desfazer',
  async executar(
    _argumentos: string,
    contexto: ContextoDeComandoDeBarra,
  ): Promise<AcaoDeComandoDeBarra> {
    const resultado = await contexto.desfazerUltimaAlteracao()
    if (resultado.tipo === 'nada_a_desfazer') {
      return {
        tipo: 'mensagem',
        texto: 'Nenhuma alteração de arquivo para desfazer nesta sessão.',
      }
    }
    const verbo = resultado.acao === 'restaurado' ? 'restaurado ao estado anterior' : 'removido'
    return {
      tipo: 'mensagem',
      texto: `Alteração desfeita: "${resultado.caminho}" ${verbo}.`,
    }
  },
}
