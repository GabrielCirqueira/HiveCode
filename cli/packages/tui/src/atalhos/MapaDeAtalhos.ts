export const ACOES_DE_ATALHO = [
  'nova_sessao',
  'trocar_modelo',
  'abrir_paleta',
  'abrir_ajuda',
  'rolar_cima',
  'rolar_baixo',
  'interromper',
  'alternar_tema',
  'alternar_diff',
  'alternar_painel',
  'encerrar',
] as const

export type AcaoDeAtalho = (typeof ACOES_DE_ATALHO)[number]

export type MapaDeAtalhos = Readonly<Record<AcaoDeAtalho, readonly string[]>>

export const ATALHOS_PADRAO: MapaDeAtalhos = {
  nova_sessao: ['ctrl+n'],
  trocar_modelo: ['ctrl+l'],
  abrir_paleta: ['ctrl+k'],
  abrir_ajuda: ['f1'],
  rolar_cima: ['pageup'],
  rolar_baixo: ['pagedown'],
  interromper: ['esc'],
  alternar_tema: ['ctrl+t'],
  alternar_diff: ['ctrl+d'],
  alternar_painel: ['ctrl+b'],
  encerrar: ['ctrl+c'],
}

export const DESCRICAO_DAS_ACOES: Readonly<Record<AcaoDeAtalho, string>> = {
  nova_sessao: 'Iniciar uma nova sessão',
  trocar_modelo: 'Trocar provedor ou modelo',
  abrir_paleta: 'Abrir a paleta de comandos',
  abrir_ajuda: 'Mostrar esta ajuda de atalhos',
  rolar_cima: 'Rolar a conversa para cima',
  rolar_baixo: 'Rolar a conversa para baixo',
  interromper: 'Interromper a resposta atual',
  alternar_tema: 'Alternar tema claro e escuro',
  alternar_diff: 'Alternar diff unificado e lado a lado',
  alternar_painel: 'Mostrar ou ocultar o painel lateral',
  encerrar: 'Encerrar o Hivecode',
}
