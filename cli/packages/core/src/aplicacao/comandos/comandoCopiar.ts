import type { AcaoDeComandoDeBarra, ComandoDeBarra } from '@/dominio/comandos/ComandoDeBarra'

export const comandoCopiar: ComandoDeBarra = {
  nome: 'copiar',
  descricao: 'Copia as últimas N respostas do assistente em markdown original.',
  uso: '/copiar [n]',
  async executar(argumentos: string): Promise<AcaoDeComandoDeBarra> {
    const bruto = argumentos.trim()
    if (bruto.length === 0) {
      return {
        tipo: 'copiar_respostas',
        quantidade: 1,
        texto: 'Copiando última resposta do assistente.',
      }
    }
    const quantidade = Number.parseInt(bruto, 10)
    if (!Number.isFinite(quantidade) || quantidade <= 0 || String(quantidade) !== bruto) {
      return {
        tipo: 'mensagem',
        texto: 'Uso: /copiar [n] — informe um número inteiro positivo.',
      }
    }
    return {
      tipo: 'copiar_respostas',
      quantidade,
      texto: `Copiando últimas ${quantidade} respostas do assistente.`,
    }
  },
}
