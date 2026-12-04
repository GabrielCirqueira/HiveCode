import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

const LIMITE_PADRAO_DE_CARACTERES = 32_000
const LIMITE_PADRAO_DE_ARQUIVOS_POR_PASTA = 20
const SUFIXOS_ENV_PERMITIDOS = ['.env.example', '.env.sample', '.env.template']
const PADRAO_REFERENCIA_ARQUIVO = /(^|[\s([{"'])@([A-Za-z0-9_./-]+)/g

export type OpcoesDeExpansaoDeArquivos = {
  readonly sistemaDeArquivos: SistemaDeArquivos
  readonly limiteTotalDeCaracteres?: number
  readonly limiteDeArquivosPorPasta?: number
  readonly segredos?: readonly string[]
}

type EstadoDeExpansao = {
  caracteresRestantes: number
  readonly limitePorPasta: number
  readonly segredos: readonly string[]
  readonly blocos: string[]
}

function limparPontuacaoFinal(caminhoBruto: string): string {
  return caminhoBruto.replace(/[.,;:!?)\]]+$/, '')
}

function extrairReferenciasUnicas(entrada: string): readonly string[] {
  const unicas: string[] = []
  const vistas = new Set<string>()
  for (const correspondencia of entrada.matchAll(PADRAO_REFERENCIA_ARQUIVO)) {
    const bruto = correspondencia[2]
    if (!bruto) {
      continue
    }
    const caminho = limparPontuacaoFinal(bruto)
    if (caminho.length === 0 || vistas.has(caminho)) {
      continue
    }
    vistas.add(caminho)
    unicas.push(caminho)
  }
  return unicas
}

function ehArquivoEnvBloqueado(caminho: string): boolean {
  const nome = caminho.replaceAll('\\', '/').split('/').pop()?.toLowerCase() ?? ''
  if (SUFIXOS_ENV_PERMITIDOS.includes(nome)) {
    return false
  }
  return nome === '.env' || nome.startsWith('.env.')
}

function formatarBlocoDeArquivo(
  caminho: string,
  conteudoBruto: string,
  estado: EstadoDeExpansao,
): string {
  const seguro = ocultarSegredos(conteudoBruto, estado.segredos)
  if (estado.caracteresRestantes <= 0) {
    return `[Aviso: conteúdo de "${caminho}" omitido porque o limite total de contexto foi atingido.]`
  }
  if (seguro.length <= estado.caracteresRestantes) {
    estado.caracteresRestantes -= seguro.length
    return `<arquivo caminho="${caminho}">\n${seguro}\n</arquivo>`
  }
  const trecho = seguro.slice(0, estado.caracteresRestantes)
  estado.caracteresRestantes = 0
  return `<arquivo caminho="${caminho}" truncado="true">\n${trecho}\n[Conteúdo truncado por atingir o limite de tamanho]\n</arquivo>`
}

async function tentarExpandirPasta(
  caminho: string,
  sistemaDeArquivos: SistemaDeArquivos,
  estado: EstadoDeExpansao,
): Promise<boolean> {
  let arquivos: readonly string[]
  try {
    arquivos = await sistemaDeArquivos.listar(caminho)
  } catch (erro) {
    if (erro instanceof ArquivoForaDoProjeto) {
      estado.blocos.push(`[Aviso: caminho "@${caminho}" está fora da raiz do projeto.]`)
      return true
    }
    return false
  }
  const permitidos = arquivos
    .filter((item) => !item.startsWith('.git/') && !ehArquivoEnvBloqueado(item))
    .sort()
  if (permitidos.length === 0) {
    return false
  }
  const selecionados = permitidos.slice(0, estado.limitePorPasta)
  for (const arquivo of selecionados) {
    const conteudo = await sistemaDeArquivos.lerTexto(arquivo)
    estado.blocos.push(formatarBlocoDeArquivo(arquivo, conteudo, estado))
  }
  if (permitidos.length > selecionados.length) {
    estado.blocos.push(
      `[Aviso: pasta "${caminho}" truncada — exibidos ${selecionados.length} de ${permitidos.length} arquivos.]`,
    )
  }
  return true
}

async function expandirUmaReferencia(
  caminho: string,
  sistemaDeArquivos: SistemaDeArquivos,
  estado: EstadoDeExpansao,
): Promise<void> {
  if (ehArquivoEnvBloqueado(caminho)) {
    estado.blocos.push(`[Aviso: leitura de "@${caminho}" bloqueada por segurança.]`)
    return
  }
  if (!caminho.endsWith('/')) {
    try {
      const conteudo = await sistemaDeArquivos.lerTexto(caminho)
      estado.blocos.push(formatarBlocoDeArquivo(caminho, conteudo, estado))
      return
    } catch (erro) {
      if (erro instanceof ArquivoForaDoProjeto) {
        estado.blocos.push(`[Aviso: caminho "@${caminho}" está fora da raiz do projeto.]`)
        return
      }
    }
  }
  const expandiuPasta = await tentarExpandirPasta(caminho, sistemaDeArquivos, estado)
  if (!expandiuPasta) {
    estado.blocos.push(`[Aviso: "@${caminho}" não foi encontrado no projeto.]`)
  }
}

export async function expandirArquivos(
  entrada: string,
  opcoes: OpcoesDeExpansaoDeArquivos,
): Promise<string> {
  const referencias = extrairReferenciasUnicas(entrada)
  if (referencias.length === 0) {
    return entrada
  }
  const estado: EstadoDeExpansao = {
    caracteresRestantes: opcoes.limiteTotalDeCaracteres ?? LIMITE_PADRAO_DE_CARACTERES,
    limitePorPasta: opcoes.limiteDeArquivosPorPasta ?? LIMITE_PADRAO_DE_ARQUIVOS_POR_PASTA,
    segredos: opcoes.segredos ?? [],
    blocos: [],
  }
  for (const referencia of referencias) {
    await expandirUmaReferencia(referencia, opcoes.sistemaDeArquivos, estado)
  }
  return `${entrada}\n\n${estado.blocos.join('\n\n')}`
}
