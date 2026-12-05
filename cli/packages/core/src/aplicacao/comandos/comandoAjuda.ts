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
  'Esc           Interrompe a resposta ou limpa a entrada',
  'Ctrl+R        Abrir seletor de sessões salvas',
  'Ctrl+O        Expandir/recolher último grupo de ferramentas (Ctrl+Shift+O todos)',
  'Ctrl+G        Alternar modo de visualização de diff',
  'Ctrl+K        Paleta de comandos',
  'Ctrl+B        Painel lateral',
  'Ctrl+T        Alternar variante claro/escuro do tema',
  'Ctrl+N        Nova aba (Ctrl+W fecha · Ctrl+]/[ alterna)',
  'Ctrl+L        Trocar modelo',
  'F1            Ajuda de atalhos',
  's / a / n     Aprovar permissão (uma vez / sempre / negar)',
  '↑ / ↓         Histórico de entradas',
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
