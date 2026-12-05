import type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

const MAXIMO_SUGESTOES_DE_CAMINHO = 5

function normalizarCaminhoRelativo(caminho: string): string {
  return caminho.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/+$/, '') || '.'
}

function extrairEntradasImediatas(
  arquivos: readonly string[],
  prefixoPai: string,
): readonly string[] {
  const conjunto = new Set<string>()
  const prefixo = prefixoPai === '.' ? '' : `${prefixoPai}/`
  for (const arquivo of arquivos) {
    const relativo =
      prefixo.length > 0 && arquivo.startsWith(prefixo) ? arquivo.slice(prefixo.length) : arquivo
    const segmento = relativo.split('/')[0]
    if (!segmento) {
      continue
    }
    conjunto.add(relativo.includes('/') ? `${segmento}/` : segmento)
  }
  return Array.from(conjunto).sort()
}

async function tentarListarPai(
  sistemaDeArquivos: SistemaDeArquivos,
  pai: string,
): Promise<string | undefined> {
  try {
    const arquivos = await sistemaDeArquivos.listar(pai)
    const entradas = extrairEntradasImediatas(arquivos, pai).slice(0, MAXIMO_SUGESTOES_DE_CAMINHO)
    if (entradas.length === 0) {
      return undefined
    }
    const rotuloPai = pai === '.' ? 'na raiz' : `em "${pai}/"`
    return `${rotuloPai} há: ${entradas.join(', ')}`
  } catch {
    return undefined
  }
}

export async function sugerirCaminhosNoDiretorioPai(
  sistemaDeArquivos: SistemaDeArquivos,
  caminhoInexistente: string,
): Promise<string | undefined> {
  const normalizado = normalizarCaminhoRelativo(caminhoInexistente)
  const partes = normalizado === '.' ? [] : normalizado.split('/')
  for (let i = partes.length - 1; i >= 0; i--) {
    const pai = i === 0 ? '.' : partes.slice(0, i).join('/')
    const sugestao = await tentarListarPai(sistemaDeArquivos, pai)
    if (sugestao) {
      return sugestao
    }
  }
  return undefined
}

function pontuarLinhaPorTermos(linha: string, termos: readonly string[]): number {
  const baixo = linha.toLowerCase()
  let pontos = 0
  for (const termo of termos) {
    if (baixo.includes(termo)) {
      pontos += 1
    }
  }
  return pontos
}

export function encontrarLinhaMaisParecida(
  conteudo: string,
  textoAntigo: string,
): string | undefined {
  const primeiraLinhaAlvo = textoAntigo
    .split(/\r?\n/)
    .find((l) => l.trim().length > 0)
    ?.trim()
  if (!primeiraLinhaAlvo) {
    return undefined
  }
  const termos = primeiraLinhaAlvo
    .toLowerCase()
    .split(/[^a-z0-9_]+/)
    .filter((t) => t.length >= 2)
  if (termos.length === 0) {
    return undefined
  }
  const linhas = conteudo.split(/\r?\n/)
  let melhorPontuacao = 0
  let melhorLinha = -1
  for (let i = 0; i < linhas.length; i++) {
    const pontos = pontuarLinhaPorTermos(linhas[i] ?? '', termos)
    if (pontos > melhorPontuacao) {
      melhorPontuacao = pontos
      melhorLinha = i
    }
  }
  if (melhorLinha === -1) {
    return undefined
  }
  return `Linha mais parecida (${melhorLinha + 1}): ${(linhas[melhorLinha] ?? '').trim().slice(0, 120)}`
}
