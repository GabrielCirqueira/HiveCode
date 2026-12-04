import { z } from 'zod'
import { ArquivoForaDoProjeto } from '../../dominio/erros/ArquivoForaDoProjeto'
import type { ResultadoDaFerramenta } from '../../dominio/ResultadoDaFerramenta'
import type { Ferramenta } from '../../portas/Ferramenta'
import type { SistemaDeArquivos } from '../../portas/SistemaDeArquivos'
import { carregarFiltroGitignore } from './filtroDeArquivosDoProjeto'
import { compilarGlob } from './padraoGlob'
import { TAMANHO_MAXIMO_DA_SAIDA, truncarSaidaDaFerramenta } from './truncarSaidaDaFerramenta'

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
      return {
        tipo: 'erro',
        resultado: {
          tipo: 'falha_esperada',
          motivo: `Não foi possível buscar arquivos em "${caminho}". Confira o diretório usando listarArquivos.`,
        },
      }
    }
  }
}

