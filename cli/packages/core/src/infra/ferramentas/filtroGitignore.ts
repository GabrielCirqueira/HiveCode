type RegraGitignore = {
  readonly negacao: boolean
  readonly expressao: RegExp
}

function escaparRegex(texto: string): string {
  return texto.replace(/[.+^${}()|[\]\\]/g, '\\$&')
}

function globParaRegex(padrao: string): string {
  const marcadorDuplo = '__GLOB_DUPLO__'
  const marcadorSimples = '__GLOB_SIMPLES__'
  const marcadorUnico = '__GLOB_UNICO__'
  const protegido = padrao
    .replaceAll('**', marcadorDuplo)
    .replaceAll('*', marcadorSimples)
    .replaceAll('?', marcadorUnico)
  return escaparRegex(protegido)
    .replaceAll(marcadorDuplo, '.*')
    .replaceAll(marcadorSimples, '[^/]*')
    .replaceAll(marcadorUnico, '[^/]')
}

function compilarRegra(linha: string): RegraGitignore | undefined {
  const aparada = linha.trim()
  if (aparada.length === 0 || aparada.startsWith('#')) {
    return undefined
  }
  const negacao = aparada.startsWith('!')
  let corpo = negacao ? aparada.slice(1) : aparada
  if (corpo.length === 0) {
    return undefined
  }
  const apenasDiretorio = corpo.endsWith('/')
  if (apenasDiretorio) {
    corpo = corpo.slice(0, -1)
  }
  const ancorado = corpo.startsWith('/') || corpo.includes('/')
  if (corpo.startsWith('/')) {
    corpo = corpo.slice(1)
  }
  const padraoRegex = globParaRegex(corpo)
  const prefixo = ancorado ? '^' : '(?:^|/)'
  const sufixo = apenasDiretorio ? '(?:/.*)?$' : '(?:/.*|$)'
  return { negacao, expressao: new RegExp(`${prefixo}${padraoRegex}${sufixo}`) }
}

export function criarFiltroGitignore(conteudoGitignore: string): (caminho: string) => boolean {
  const regras: RegraGitignore[] = []
  for (const linha of conteudoGitignore.split(/\r?\n/)) {
    const regra = compilarRegra(linha)
    if (regra) {
      regras.push(regra)
    }
  }
  return (caminhoRelativo: string): boolean => {
    const limpo = caminhoRelativo.replaceAll('\\', '/').replace(/^\.\//, '')
    if (limpo === '.git' || limpo.startsWith('.git/')) {
      return true
    }
    let ignorado = false
    for (const regra of regras) {
      if (regra.expressao.test(limpo)) {
        ignorado = !regra.negacao
      }
    }
    return ignorado
  }
}

