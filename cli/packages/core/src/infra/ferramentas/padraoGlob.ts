function escaparRegex(texto: string): string {
  return texto.replace(/[.+^${}()|[\]\\]/g, '\\$&')
}

export function compilarGlob(padrao: string): RegExp {
  const limpo = padrao.trim().replaceAll('\\', '/').replace(/^\.\//, '')
  const marcadorDuploBarra = '__GLOB_DUPLO_BARRA__'
  const marcadorDuplo = '__GLOB_DUPLO__'
  const marcadorSimples = '__GLOB_SIMPLES__'
  const marcadorUnico = '__GLOB_UNICO__'
  const protegido = limpo
    .replaceAll('**/', marcadorDuploBarra)
    .replaceAll('**', marcadorDuplo)
    .replaceAll('*', marcadorSimples)
    .replaceAll('?', marcadorUnico)
  const corpo = escaparRegex(protegido)
    .replaceAll(marcadorDuploBarra, '(?:.*/)?')
    .replaceAll(marcadorDuplo, '.*')
    .replaceAll(marcadorSimples, '[^/]*')
    .replaceAll(marcadorUnico, '[^/]')
  const ancora = limpo.includes('/') ? '^' : '(?:^|/)'
  return new RegExp(`${ancora}${corpo}$`)
}

