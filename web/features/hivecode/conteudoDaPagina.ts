export const COMANDO_DE_INSTALACAO =
  'curl -fsSL https://raw.githubusercontent.com/GabrielCirqueira/HiveCode/main/cli/scripts/instalar.sh | bash'

export const requisitos = [
  'Linux, macOS ou Windows',
  'Nenhum runtime extra para o binário',
  'Pelo menos uma chave de API OpenAI-compatível',
] as const

export const passosDoEnv = [
  {
    titulo: 'Copie o exemplo',
    detalhe: 'Na pasta do projeto: cp .env.example .env',
  },
  {
    titulo: 'Preencha as chaves',
    detalhe: 'Use os nomes de variavelDaChave do providers.json (ex.: GROQ_API_KEY).',
  },
  {
    titulo: 'Opcional global',
    detalhe: '~/.config/hivecode/.env serve para as mesmas chaves em vários projetos.',
  },
] as const

export const primeiroUso = [
  {
    comando: 'hivecode --version',
    descricao: 'Confere se o binário está no PATH',
  },
  {
    comando: 'hivecode doctor',
    descricao: 'Valida chaves, providers.json e conexão',
  },
  {
    comando: 'hivecode',
    descricao: 'Abre o modo interativo (TUI)',
  },
  {
    comando: 'hivecode run "explique este projeto"',
    descricao: 'Um pedido pontual sem interface',
  },
] as const

export const atalhosPrincipais = [
  { tecla: 'Ctrl+K', acao: 'Paleta de comandos' },
  { tecla: 'F1', acao: 'Ajuda de atalhos' },
  { tecla: 'Ctrl+N', acao: 'Nova aba' },
  { tecla: 'Ctrl+W', acao: 'Fechar aba' },
  { tecla: 'Ctrl+T', acao: 'Alternar tema' },
  { tecla: 'Ctrl+B', acao: 'Painel lateral' },
  { tecla: 'Esc', acao: 'Interromper resposta' },
  { tecla: 's / a / n', acao: 'Aprovar permissão' },
] as const
