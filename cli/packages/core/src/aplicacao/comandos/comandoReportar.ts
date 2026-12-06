import type { AcaoDeComandoDeBarra, ComandoDeBarra } from '@/dominio/comandos/ComandoDeBarra'

export const comandoReportar: ComandoDeBarra = {
  nome: 'reportar',
  descricao: 'Envia esta sessão para a web',
  uso: '/reportar [nota] | /reportar confirmar [nota]',
  async executar(argumentos, contexto): Promise<AcaoDeComandoDeBarra> {
    if (!contexto.enviarRelatorio) {
      return {
        tipo: 'mensagem',
        texto: 'Execute hivecode login para vincular a conta.',
      }
    }
    const confirmar = argumentos.startsWith('confirmar')
    const nota = (confirmar ? argumentos.replace(/^confirmar\s*/, '') : argumentos).trim()
    const texto = await contexto.enviarRelatorio(contexto.sessaoAtualId, {
      nota: nota.replace(/\bconsentir\b/, '').trim(),
      apenasResumo: !confirmar,
      consentir: argumentos.includes('consentir'),
    })
    return {
      tipo: 'mensagem',
      texto: confirmar ? texto : `${texto}\nRepita com /reportar confirmar para enviar.`,
    }
  },
}
