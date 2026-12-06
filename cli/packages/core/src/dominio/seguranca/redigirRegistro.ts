import type { RegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'

const PADROES_DE_EXCLUSAO_PADRAO = ['.env*', '*.pem', '*.key', 'id_rsa*'] as const

const PREFIXOS_DE_CHAVE = [
  'sk-or-v1-',
  'kilo_pat_',
  'nvapi-',
  'gsk_',
  'csk_',
  'mstrl_',
  'AIza',
  'AQ.',
  'sk-',
]

export type ResultadoDaRedacao = {
  readonly registro: RegistroDeSessao
  readonly segredosOcultados: number
  readonly arquivosExcluidos: number
}

type Contagem = { segredos: number; arquivos: number }

function globParaRegex(glob: string): RegExp {
  const corpo = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')
  return new RegExp(`^${corpo}$`, 'i')
}

function caminhoExcluido(caminho: string, padroes: readonly string[]): boolean {
  const nome = caminho.split('/').pop() ?? caminho
  return padroes.some((padrao) => globParaRegex(padrao).test(nome))
}

function substituir(texto: string, padrao: RegExp, marcador: string, contagem: Contagem): string {
  return texto.replace(padrao, () => {
    contagem.segredos += 1
    return marcador
  })
}

export function redigirTexto(
  texto: string,
  contagem: Contagem = { segredos: 0, arquivos: 0 },
): string {
  let atual = texto
  atual = substituir(
    atual,
    /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
    '[REDIGIDO:pem]',
    contagem,
  )
  atual = substituir(
    atual,
    /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g,
    '[REDIGIDO:jwt]',
    contagem,
  )
  atual = substituir(
    atual,
    /Authorization:\s*Bearer\s+\S+/gi,
    'Authorization: Bearer [REDIGIDO:bearer]',
    contagem,
  )
  atual = substituir(atual, /https?:\/\/[^/\s:@]+:[^/\s@]+@/gi, 'https://[REDIGIDO:url]@', contagem)
  for (const prefixo of PREFIXOS_DE_CHAVE) {
    const padrao = new RegExp(
      `${prefixo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[A-Za-z0-9_-]{16,}`,
      'g',
    )
    atual = substituir(atual, padrao, `[REDIGIDO:chave]`, contagem)
  }
  return atual
}

function redigirValor(valor: unknown, chave: string | undefined, contagem: Contagem): unknown {
  if (typeof valor === 'string') {
    if (chave && /(KEY|TOKEN|SECRET|PASSWORD)$/i.test(chave)) {
      contagem.segredos += 1
      return '[REDIGIDO:variavel]'
    }
    return redigirTexto(valor, contagem)
  }
  if (Array.isArray(valor)) {
    return valor.map((item) => redigirValor(item, undefined, contagem))
  }
  if (valor !== null && typeof valor === 'object') {
    const saida: Record<string, unknown> = {}
    for (const [nome, item] of Object.entries(valor)) {
      saida[nome] = redigirValor(item, nome, contagem)
    }
    return saida
  }
  return valor
}

function excluirArquivo(
  dados: Record<string, unknown>,
  padroes: readonly string[],
  contagem: Contagem,
): Record<string, unknown> {
  const caminho = typeof dados.caminho === 'string' ? dados.caminho : ''
  if (!caminhoExcluido(caminho, padroes)) {
    return dados
  }
  contagem.arquivos += 1
  const saida = { ...dados }
  for (const campo of ['conteudo', 'diff', 'saida'] as const) {
    if (typeof saida[campo] === 'string') {
      saida[campo] = '[ARQUIVO EXCLUÍDO]'
    }
  }
  return saida
}

export function redigirRegistro(
  registro: RegistroDeSessao,
  excluir: readonly string[] = PADROES_DE_EXCLUSAO_PADRAO,
): ResultadoDaRedacao {
  const contagem: Contagem = { segredos: 0, arquivos: 0 }
  const dados = excluirArquivo(
    redigirValor(registro.dados, undefined, contagem) as Record<string, unknown>,
    excluir,
    contagem,
  )
  return {
    registro: { ...registro, dados } as RegistroDeSessao,
    segredosOcultados: contagem.segredos,
    arquivosExcluidos: contagem.arquivos,
  }
}

export function formatarResumoDaRedacao(resultado: ResultadoDaRedacao): string {
  return `Segredos ocultados: ${resultado.segredosOcultados}. Arquivos excluídos: ${resultado.arquivosExcluidos}.`
}
