const PADRAO_NOME_DE_VARIAVEL = /^[A-Za-z_][A-Za-z0-9_]*$/

function desescaparAspasDuplas(valor: string): string {
  return valor
    .replaceAll('\\n', '\n')
    .replaceAll('\\r', '\r')
    .replaceAll('\\t', '\t')
    .replaceAll('\\"', '"')
    .replaceAll('\\\\', '\\')
}

function extrairValorSemAspas(bruto: string): string {
  const indiceComentario = bruto.search(/\s#/)
  const semComentario = indiceComentario === -1 ? bruto : bruto.slice(0, indiceComentario)
  return semComentario.trim()
}

function normalizarValorEnv(bruto: string): string {
  const aparado = bruto.trim()
  if (aparado.length >= 2 && aparado.startsWith('"') && aparado.endsWith('"')) {
    return desescaparAspasDuplas(aparado.slice(1, -1))
  }
  if (aparado.length >= 2 && aparado.startsWith("'") && aparado.endsWith("'")) {
    return aparado.slice(1, -1)
  }
  return extrairValorSemAspas(aparado)
}

function extrairParDaLinha(linha: string): readonly [string, string] | undefined {
  const aparada = linha.trim()
  if (aparada.length === 0 || aparada.startsWith('#')) {
    return undefined
  }
  const semExport = aparada.startsWith('export ') ? aparada.slice(7).trim() : aparada
  const indiceIgual = semExport.indexOf('=')
  if (indiceIgual <= 0) {
    return undefined
  }
  const chave = semExport.slice(0, indiceIgual).trim()
  if (!PADRAO_NOME_DE_VARIAVEL.test(chave)) {
    return undefined
  }
  const valor = normalizarValorEnv(semExport.slice(indiceIgual + 1))
  return [chave, valor]
}

export function analisarArquivoEnv(conteudo: string): Readonly<Record<string, string>> {
  const resultado: Record<string, string> = {}
  const linhas = conteudo.split(/\r?\n/)
  for (const linha of linhas) {
    const par = extrairParDaLinha(linha)
    if (par) {
      resultado[par[0]] = par[1]
    }
  }
  return resultado
}
