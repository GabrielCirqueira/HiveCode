import type { ConjuntoDeIcones } from '@tui/temas/TemaDoHivecode'

const ICONES_UNICODE: ConjuntoDeIcones = {
  marca: '◆',
  prompt: '›',
  usuario: '●',
  assistente: '◈',
  ferramenta: '⚙',
  sucesso: '✓',
  erro: '✕',
  aviso: '▲',
  provedor: '⚡',
  tema: '◐',
  carregando: '◌',
  separador: '·',
}

const ICONES_ASCII: ConjuntoDeIcones = {
  marca: '*',
  prompt: '>',
  usuario: '@',
  assistente: '#',
  ferramenta: '[+]',
  sucesso: '[ok]',
  erro: '[x]',
  aviso: '[!]',
  provedor: '[p]',
  tema: '[t]',
  carregando: '...',
  separador: '|',
}

export function obterIconesDoTerminal(suportaUnicode: boolean): ConjuntoDeIcones {
  return suportaUnicode ? ICONES_UNICODE : ICONES_ASCII
}
