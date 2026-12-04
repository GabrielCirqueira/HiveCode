import type {
  AcaoDeComandoDeBarra,
  ComandoDeBarra,
  ContextoDeComandoDeBarra,
} from '@/dominio/comandos/ComandoDeBarra'

const ATALHOS_PREVISTOS = [
  'Ctrl+K  Paleta de comandos',
  'Ctrl+B  Painel lateral',
  'F1      Ajuda de atalhos',
  'Esc     Interrompe a resposta / limpa a entrada',
  'Ctrl+T  Alterna tema claro e escuro',
  'Ctrl+N  Nova sessão',
  'Ctrl+L  Trocar modelo',
  's/a/n   Aprovar (uma vez / sempre / negar)',
  '↑ / ↓   Histórico de entradas',
]

export const comandoAjuda: ComandoDeBarra = {
  nome: 'ajuda',
  descricao: 'Mostra os comandos de barra e atalhos disponíveis.',
  uso: '/ajuda',
  async executar(
    _argumentos: string,
    contexto: ContextoDeComandoDeBarra,
  ): Promise<AcaoDeComandoDeBarra> {
    const comandos = contexto
      .listarComandos()
      .map((item) => `  ${item.uso.padEnd(28)} ${item.descricao}`)
    return {
      tipo: 'mensagem',
      texto: `Comandos disponíveis:\n${comandos.join('\n')}\n\nAtalhos:\n  ${ATALHOS_PREVISTOS.join('\n  ')}`,
    }
  },
}
