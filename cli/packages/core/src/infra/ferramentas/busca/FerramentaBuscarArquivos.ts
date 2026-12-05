import { z } from 'zod'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import type { ResultadoDaFerramenta } from '@/dominio/ferramentas/ResultadoDaFerramenta'
import { compilarGlob } from '@/infra/ferramentas/busca/padraoGlob'
import { carregarFiltroGitignore } from '@/infra/ferramentas/suporte/filtroDeArquivosDoProjeto'
import { sugerirCaminhosNoDiretorioPai } from '@/infra/ferramentas/suporte/sugerirCaminhosParecidos'
import {
  TAMANHO_MAXIMO_DA_SAIDA,
  truncarSaidaDaFerramenta,
} from '@/infra/ferramentas/suporte/truncarSaidaDaFerramenta'
import type { Ferramenta } from '@/portas/agente/Ferramenta'
import type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

const LIMITE_PADRAO_DE_ARQUIVOS_ENCONTRADOS = 100

const EsquemaBuscarArquivos = z.object({
  padrao: z.string().trim().min(1, 'informe o padrão glob de busca'),
  caminho: z.string().trim().min(1).optional(),
  limiteDeResultados: z.number().int().positive().max(500).optional(),
})

export type ArgumentosBuscarArquivos = z.infer<typeof EsquemaBuscarArquivos>

export type OpcoesFerramentaBuscarArquivos = {
  readonly sistemaDeArquivos: SistemaDeArquivos
  readonly limitePadraoDeResultados?: number
  readonly limiteDeSaida?: number
}

function validarPadraoGlob(padrao: string): string | undefined {
  if (padrao.includes('\0') || padrao.includes('..')) {
    return 'Padrão glob não pode conter ".." ou caractere nulo. Exemplo válido: "**/*.test.ts".'
  }
  const abertos = (padrao.match(/\[/g) ?? []).length
  const fechados = (padrao.match(/\]/g) ?? []).length
  if (abertos !== fechados || padrao.includes('[]')) {
    return `Padrão glob "${padrao}" possui colchetes inválidos ou vazios. Exemplo válido: "src/**/*.ts".`
  }
  return undefined
}

export class FerramentaBuscarArquivos implements Ferramenta<ArgumentosBuscarArquivos> {
  readonly nome = 'buscarArquivos'
  readonly descricao =
    'Busca arquivos por padrão glob respeitando .gitignore. Ex: {"padrao":"**/*.test.ts","caminho":"packages/core"}.'
  readonly esquema = EsquemaBuscarArquivos

  private readonly sistemaDeArquivos: SistemaDeArquivos
  private readonly limitePadraoDeResultados: number
  private readonly limiteDeSaida: number

  constructor(opcoes: OpcoesFerramentaBuscarArquivos) {
    this.sistemaDeArquivos = opcoes.sistemaDeArquivos
    this.limitePadraoDeResultados =
      opcoes.limitePadraoDeResultados ?? LIMITE_PADRAO_DE_ARQUIVOS_ENCONTRADOS
    this.limiteDeSaida = opcoes.limiteDeSaida ?? TAMANHO_MAXIMO_DA_SAIDA
  }

  async executar(argumentos: ArgumentosBuscarArquivos): Promise<ResultadoDaFerramenta> {
    const erroPadrao = validarPadraoGlob(argumentos.padrao)
    if (erroPadrao) {
      return { tipo: 'falha_esperada', motivo: erroPadrao }
    }
    const listagem = await this.listarComTratamento(argumentos.caminho ?? '.')
    if (listagem.tipo === 'erro') {
      return listagem.resultado
    }
    const deveIgnorar = await carregarFiltroGitignore(this.sistemaDeArquivos)
    const filtroGlob = compilarGlob(argumentos.padrao)
    const encontrados = listagem.arquivos
      .filter((arquivo) => !deveIgnorar(arquivo) && filtroGlob.test(arquivo))
      .sort()
    if (encontrados.length === 0) {
      return { tipo: 'sucesso', saida: 'Nenhum arquivo encontrado para o padrão informado.' }
    }
    const limite = argumentos.limiteDeResultados ?? this.limitePadraoDeResultados
    const exibidos = encontrados.slice(0, limite)
    const corpo = exibidos.join('\n')
    const saidaComAviso =
      encontrados.length > limite
        ? `${corpo}\n\n[RESULTADOS TRUNCADOS: exibidos ${exibidos.length} de ${encontrados.length} arquivos. Refine "padrao" ou "caminho".]`
        : corpo
    return { tipo: 'sucesso', saida: truncarSaidaDaFerramenta(saidaComAviso, this.limiteDeSaida) }
  }

  private async listarComTratamento(
    caminho: string,
  ): Promise<
    | { readonly tipo: 'ok'; readonly arquivos: readonly string[] }
    | { readonly tipo: 'erro'; readonly resultado: ResultadoDaFerramenta }
  > {
    try {
      return { tipo: 'ok', arquivos: await this.sistemaDeArquivos.listar(caminho) }
    } catch (erro) {
      if (erro instanceof ArquivoForaDoProjeto) {
        throw erro
      }
      const sugestao = await sugerirCaminhosNoDiretorioPai(this.sistemaDeArquivos, caminho)
      const sufixo = sugestao ? `; ${sugestao}.` : '. Confira o diretório usando listarArquivos.'
      return {
        tipo: 'erro',
        resultado: {
          tipo: 'falha_esperada',
          motivo: `Não foi possível buscar arquivos em "${caminho}"${sufixo}`,
        },
      }
    }
  }
}
