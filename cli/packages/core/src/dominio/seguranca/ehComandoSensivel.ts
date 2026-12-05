const PADROES_COMANDO_SENSIVEL: readonly RegExp[] = [
  /(?:^|[;&|]\s*)(?:env|printenv|set)\b/i,
  /(?:^|[;&|]\s*)export(?:\s+-p)?\s*(?:$|[;&|])/i,
  /\b(?:cat|type|head|tail|less|more|grep|awk|sed|nl|bat)\b[^\n;&|]*\.env(?:\.[A-Za-z0-9_-]+)?\b/i,
  /[<>]\s*[^\s;&|]*\.env(?:\.[A-Za-z0-9_-]+)?\b/i,
]

const PADRAO_EXCECAO_ENV_EXEMPLO = /\.env\.(?:example|sample|template)\b/i

export function ehComandoSensivel(comando: string): boolean {
  const limpo = comando.trim()
  if (limpo.length === 0) {
    return false
  }
  const semExemplos = limpo.replace(PADRAO_EXCECAO_ENV_EXEMPLO, 'exemplo_publico')
  return PADROES_COMANDO_SENSIVEL.some((padrao) => padrao.test(semExemplos))
}
