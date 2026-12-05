import type {
  AcaoDeComandoDeBarra,
  ComandoDeBarra,
  ContextoDeComandoDeBarra,
} from '@/dominio/comandos/ComandoDeBarra'

const ATALHOS_PREVISTOS = [
  'Ctrl+C        Copiar seleção / interromper resposta / limpar entrada / 2x sair',
  'Ctrl+Shift+C  Copiar seleção para a área de transferência',
  'Shift+arrastar Seleção nativa do terminal (ou mouse: false em config.json)',
  'Ctrl+D        Sair (com entrada vazia)',
  'Esc     Interrompe a resposta em andamento',
  'Ctrl+O  Expandir ou recolher último grupo de ferramentas (Ctrl+Shift+O todos)',
  'Ctrl+K  Paleta de comandos',
  'Ctrl+B  Painel lateral',
  'F1      Ajuda de atalhos',
  'Ctrl+T  Alterna tema claro e escuro',
  'Ctrl+N  Nova aba',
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
