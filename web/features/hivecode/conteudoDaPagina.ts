export const COMANDO_DE_INSTALACAO =
  'curl -fsSL https://raw.githubusercontent.com/GabrielCirqueira/HiveCode/main/cli/scripts/instalar.sh | bash'

export const COMANDO_DE_INSTALACAO_WINDOWS =
  'irm https://raw.githubusercontent.com/GabrielCirqueira/HiveCode/main/cli/scripts/instalar.ps1 | iex'

export const requisitos = [
  'Linux, macOS ou Windows (instalador com verificação SHA256)',
  'Nenhum runtime extra para o binário',
  'Pelo menos uma chave de API OpenAI-compatível',
] as const

export const passosDoEnv = [
  {
    titulo: 'Copie o exemplo',
    detalhe:
      'Na pasta global: cp .env.example ~/.config/hivecode/.env && chmod 600 ~/.config/hivecode/.env',
  },
  {
    titulo: 'Preencha as chaves',
    detalhe:
      'Use os nomes de variavelDaChave do providers.json (ex.: GROQ_API_KEY, MISTRAL_API_KEY).',
  },
  {
    titulo: 'Verifique ferramentas',
    detalhe: 'Rode hivecode doctor --ferramentas para testar 2 rodadas e salvar capacidades.json.',
  },
] as const

export const primeiroUso = [
  {
    comando: 'hivecode --version',
    descricao: 'Confere a versão instalada no PATH',
  },
  {
    comando: 'hivecode doctor --ferramentas',
    descricao: 'Valida chaves, provedores, streaming e chamadas de ferramenta',
  },
  {
    comando: 'hivecode',
    descricao: 'Abre a TUI (tema Neon Grid, abas, diff por trechos e mouse)',
  },
  {
    comando: 'hivecode -c',
    descricao: 'Retoma a última sessão salva neste diretório',
  },
  {
    comando: 'hivecode run "explique este projeto"',
    descricao: 'Executa um pedido pontual sem interface',
  },
  {
    comando: 'hivecode atualizar --verificar',
    descricao: 'Verifica se há nova release estável com checksum SHA256',
  },
] as const

export const atalhosPrincipais = [
  { tecla: 'Ctrl+C', acao: 'Copiar seleção / interromper / limpar / 2× sair' },
  { tecla: 'Ctrl+Shift+C', acao: 'Copiar seleção para a área de transferência' },
  { tecla: 'Ctrl+D', acao: 'Sair imediatamente com entrada vazia' },
  { tecla: 'Ctrl+R', acao: 'Seletor de sessões salvas' },
  { tecla: 'Ctrl+O', acao: 'Expandir/recolher grupo de ferramentas' },
  { tecla: 'Ctrl+G', acao: 'Alternar modo de visualização de diff' },
  { tecla: 'Ctrl+K', acao: 'Paleta de comandos' },
  { tecla: 'F1', acao: 'Ajuda de atalhos' },
  { tecla: 'Ctrl+N / Ctrl+W', acao: 'Nova aba / fechar aba' },
  { tecla: 'Ctrl+T', acao: 'Alternar tema claro/escuro (/tema neon|verde|gelo|honey)' },
  { tecla: 'Ctrl+B', acao: 'Painel lateral' },
  { tecla: 'Ctrl+L', acao: 'Trocar modelo' },
  { tecla: 'Esc', acao: 'Interromper resposta ou limpar entrada' },
  { tecla: 's / a / n', acao: 'Aprovar permissão (uma vez / sempre / negar)' },
] as const
