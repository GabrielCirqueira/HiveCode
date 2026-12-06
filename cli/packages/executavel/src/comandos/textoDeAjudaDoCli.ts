import { VERSAO_DO_HIVECODE } from '@hivecode/core'

export const TEXTO_DE_AJUDA = [
  `Hivecode ${VERSAO_DO_HIVECODE}`,
  '',
  'Uso:',
  '  hivecode [--offline]         Inicia o modo interativo sem contatar o servidor',
  '  hivecode --continuar | -c    Retoma a sessão mais recente do diretório atual',
  '  hivecode --retomar <id> | -r Retoma uma sessão pelo ID ou prefixo único',
  '  hivecode sessoes [--todas] [--json]',
  '  hivecode sessoes apagar <id>',
  '  hivecode sessoes exportar <id> [arquivo.md]',
  '  hivecode run "pedido"        Executa um único pedido sem interface',
  '  hivecode login [--token T] [--url U] [--perfil local|producao] [--nome N]',
  '  hivecode logout [--perfil local|producao]',
  '  hivecode status [--perfil local|producao]',
  '  hivecode sincronizar [--perfil local|producao]',
  '  hivecode config sincronizarSessoes on|off',
  '  hivecode reportar [--sessao id|--ultima] [--nota texto] [--sem-conteudo] [--consentir]',
  '  hivecode doctor [--web|--offline|--ferramentas|--atualizar [--aplicar]|--provedor ID]',
  '  hivecode atualizar [--verificar]',
  '  hivecode logs [--abrir]      Exibe ou abre o último arquivo de log',
  '  hivecode --version           Exibe a versão atual',
].join('\n')
