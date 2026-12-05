import type { ResultadoDaFerramenta } from '@/dominio/ferramentas/ResultadoDaFerramenta'

const LIMITE_DE_REPETICOES = 3

const FERRAMENTAS_MUTAVEIS = new Set(['editarArquivo', 'escreverArquivo', 'executarComando'])

type EntradaDeChamada = {
  contagem: number
  ultimoResultado: ResultadoDaFerramenta
  versaoDaEdicao: number
}

export type ConsultaDeRepeticao =
  | { readonly tipo: 'permitir' }
  | {
      readonly tipo: 'repeticao_de_falha'
      readonly contagem: number
      readonly motivoAnterior: string
      readonly atingiuLimite: boolean
    }
  | {
      readonly tipo: 'repeticao_de_sucesso'
      readonly contagem: number
      readonly saidaAnterior: string
      readonly atingiuLimite: boolean
    }

function normalizarValor(chave: string, valor: unknown): unknown {
  if (typeof valor === 'string') {
    const limpo = valor.trim().replace(/\s+/g, ' ')
    if (chave === 'caminho') {
      return limpo.replaceAll('\\', '/').replace(/^\.\//, '').replace(/\/+$/, '') || '.'
    }
    return limpo
  }
  if (Array.isArray(valor)) {
    return valor.map((item) => normalizarValor('', item))
  }
  if (valor !== null && typeof valor === 'object') {
    const ordenado: Record<string, unknown> = {}
    for (const nomeChave of Object.keys(valor as Record<string, unknown>).sort()) {
      ordenado[nomeChave] = normalizarValor(
        nomeChave,
        (valor as Record<string, unknown>)[nomeChave],
      )
    }
    return ordenado
  }
  return valor
}

export function canonizarChamadaDeFerramenta(
  nome: string,
  argumentos: Readonly<Record<string, unknown>>,
): string {
  return `${nome}:${JSON.stringify(normalizarValor('', argumentos))}`
}

export class RegistroDeChamadasRepetidas {
  private readonly historico = new Map<string, EntradaDeChamada>()
  private versaoDaEdicao = 0

  consultar(nome: string, argumentos: Readonly<Record<string, unknown>>): ConsultaDeRepeticao {
    const chave = canonizarChamadaDeFerramenta(nome, argumentos)
    const existente = this.historico.get(chave)
    if (!existente) {
      return { tipo: 'permitir' }
    }
    if (existente.ultimoResultado.tipo === 'falha_esperada') {
      existente.contagem += 1
      return {
        tipo: 'repeticao_de_falha',
        contagem: existente.contagem,
        motivoAnterior: existente.ultimoResultado.motivo,
        atingiuLimite: existente.contagem >= LIMITE_DE_REPETICOES,
      }
    }
    if (existente.versaoDaEdicao === this.versaoDaEdicao && !FERRAMENTAS_MUTAVEIS.has(nome)) {
      existente.contagem += 1
      return {
        tipo: 'repeticao_de_sucesso',
        contagem: existente.contagem,
        saidaAnterior: existente.ultimoResultado.saida,
        atingiuLimite: existente.contagem >= LIMITE_DE_REPETICOES,
      }
    }
    return { tipo: 'permitir' }
  }

  registrar(
    nome: string,
    argumentos: Readonly<Record<string, unknown>>,
    resultado: ResultadoDaFerramenta,
  ): void {
    if (resultado.tipo === 'sucesso' && FERRAMENTAS_MUTAVEIS.has(nome)) {
      this.versaoDaEdicao += 1
    }
    const chave = canonizarChamadaDeFerramenta(nome, argumentos)
    this.historico.set(chave, {
      contagem: 1,
      ultimoResultado: resultado,
      versaoDaEdicao: this.versaoDaEdicao,
    })
  }
}
