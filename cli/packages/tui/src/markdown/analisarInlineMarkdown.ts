export type SegmentoInlineMarkdown =
  | { readonly tipo: 'texto'; readonly texto: string }
  | { readonly tipo: 'negrito'; readonly texto: string }
  | { readonly tipo: 'italico'; readonly texto: string }
  | { readonly tipo: 'codigo'; readonly texto: string }
  | { readonly tipo: 'link'; readonly texto: string; readonly destino: string }

const PADRAO_INLINE =
  /(\\[\\*_`[\]]|`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\([^)\n]+\))/g

function classificarLinkOuTexto(trecho: string): SegmentoInlineMarkdown {
  const separador = trecho.indexOf('](')
  if (trecho.startsWith('[') && trecho.endsWith(')') && separador > 0) {
    return {
      tipo: 'link',
      texto: trecho.slice(1, separador),
      destino: trecho.slice(separador + 2, -1),
    }
  }
  return { tipo: 'texto', texto: trecho }
}

function classificarTrechoInline(trecho: string): SegmentoInlineMarkdown {
  if (trecho.startsWith('\\') && trecho.length === 2) {
    return { tipo: 'texto', texto: trecho[1] ?? '' }
  }
  if (trecho.startsWith('`')) {
    return { tipo: 'codigo', texto: trecho.slice(1, -1) }
  }
  if (trecho.startsWith('**')) {
    return { tipo: 'negrito', texto: trecho.slice(2, -2) }
  }
  if (trecho.startsWith('*')) {
    return { tipo: 'italico', texto: trecho.slice(1, -1) }
  }
  return classificarLinkOuTexto(trecho)
}

export function analisarInlineMarkdown(texto: string): readonly SegmentoInlineMarkdown[] {
  try {
    const segmentos: SegmentoInlineMarkdown[] = []
    let cursor = 0
    for (const ocorrencia of texto.matchAll(PADRAO_INLINE)) {
      const inicio = ocorrencia.index ?? 0
      if (inicio > cursor) {
        segmentos.push({ tipo: 'texto', texto: texto.slice(cursor, inicio) })
      }
      segmentos.push(classificarTrechoInline(ocorrencia[0]))
      cursor = inicio + ocorrencia[0].length
    }
    if (cursor < texto.length) {
      segmentos.push({ tipo: 'texto', texto: texto.slice(cursor) })
    }
    return segmentos.length > 0 ? segmentos : [{ tipo: 'texto', texto }]
  } catch {
    return [{ tipo: 'texto', texto }]
  }
}

export function textoVisivelInline(texto: string): string {
  return analisarInlineMarkdown(texto)
    .map((seg) => (seg.tipo === 'link' ? `${seg.texto} (${seg.destino})` : seg.texto))
    .join('')
}
