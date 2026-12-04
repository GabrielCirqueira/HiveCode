import { z } from 'zod'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import type { ResultadoDaFerramenta } from '@/dominio/ferramentas/ResultadoDaFerramenta'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import { compilarGlob } from '@/infra/ferramentas/busca/padraoGlob'
import {
  carregarFiltroGitignore,
  ehArquivoEnvBloqueado,
} from '@/infra/ferramentas/suporte/filtroDeArquivosDoProjeto'
import {
  TAMANHO_MAXIMO_DA_SAIDA,
  truncarSaidaDaFerramenta,
} from '@/infra/ferramentas/suporte/truncarSaidaDaFerramenta'
import type { Ferramenta } from '@/portas/agente/Ferramenta'
import type { ResolvedorDeChaves } from '@/portas/provedores/ResolvedorDeChaves'
import type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

const LIMITE_PADRAO_DE_RESULTADOS = 50
const LIMITE_DE_CARACTERES_POR_LINHA = 200

const EsquemaBuscarTexto = z.object({
  padrao: z.string().min(1, 'informe a expressão regular de busca'),
  caminho: z.string().trim().min(1).optional(),
  glob: z.string().trim().min(1).optional(),
  ignorarMaiusculas: z.boolean().optional(),
  limiteDeResultados: z.number().int().positive().max(500).optional(),
})

export type ArgumentosBuscarTexto = z.infer<typeof EsquemaBuscarTexto>

export type OpcoesFerramentaBuscarTexto = {
  readonly sistemaDeArquivos: SistemaDeArquivos
  readonly resolvedorDeChaves?: ResolvedorDeChaves
  readonly limitePadraoDeResultados?: number
  readonly limiteDeSaida?: number
}

function compilarRegexSegura(
  padrao: string,
  ignorarMaiusculas: boolean,
):
  | { readonly tipo: 'ok'; readonly expressao: RegExp }
  | { readonly tipo: 'erro'; readonly motivo: string } {
  try {
    return { tipo: 'ok', expressao: new RegExp(padrao, ignorarMaiusculas ? 'i' : '') }
  } catch (erro) {
    const detalhe = erro instanceof Error ? erro.message : 'sintaxe inválida'
    return {
      tipo: 'erro',
      motivo: `Expressão regular inválida ("${padrao}"): ${detalhe}. Corrija a sintaxe e tente novamente.`,
    }
  }
}

function resumirLinha(linha: string, segredos: readonly string[]): string {
  const limpa = ocultarSegredos(linha.trim(), segredos)
  if (limpa.length <= LIMITE_DE_CARACTERES_POR_LINHA) {
    return limpa
  }
  return `${limpa.slice(0, LIMITE_DE_CARACTERES_POR_LINHA)}...`
}

type ContextoDeColeta = {
  readonly arquivo: string
  readonly expressao: RegExp
  readonly limite: number
  readonly segredos: readonly string[]
}

function coletarOcorrenciasNoConteudo(
  conteudo: string,
  contexto: ContextoDeColeta,
  acumulador: string[],
): boolean {
  const linhas = conteudo.split(/\r?\n/)
  for (let indice = 0; indice < linhas.length; indice++) {
    const texto = linhas[indice] ?? ''
    if (!contexto.expressao.test(texto)) {
      continue
    }
    if (acumulador.length >= contexto.limite) {
      return true
    }
    acumulador.push(`${contexto.arquivo}:${indice + 1}: ${resumirLinha(texto, contexto.segredos)}`)
  }
  return false
}

export class FerramentaBuscarTexto implements Ferramenta<ArgumentosBuscarTexto> {
  readonly nome = 'buscarTexto'
  readonly descricao =
    'Busca texto por expressão regular nos arquivos do projeto. Ex: {"padrao":"PoolDeProvedores","caminho":"packages/core","glob":"*.ts"}.'
  readonly esquema = EsquemaBuscarTexto

  private readonly sistemaDeArquivos: SistemaDeArquivos
  private readonly resolvedorDeChaves: ResolvedorDeChaves | undefined
  private readonly limitePadraoDeResultados: number
  private readonly limiteDeSaida: number

  constructor(opcoes: OpcoesFerramentaBuscarTexto) {
    this.sistemaDeArquivos = opcoes.sistemaDeArquivos
    this.resolvedorDeChaves = opcoes.resolvedorDeChaves
    this.limitePadraoDeResultados = opcoes.limitePadraoDeResultados ?? LIMITE_PADRAO_DE_RESULTADOS
    this.limiteDeSaida = opcoes.limiteDeSaida ?? TAMANHO_MAXIMO_DA_SAIDA
  }

  async executar(argumentos: ArgumentosBuscarTexto): Promise<ResultadoDaFerramenta> {
    const regex = compilarRegexSegura(argumentos.padrao, argumentos.ignorarMaiusculas ?? false)
    if (regex.tipo === 'erro') {
      return { tipo: 'falha_esperada', motivo: regex.motivo }
    }
    const listagem = await this.listarArquivosCandidatos(argumentos.caminho ?? '.', argumentos.glob)
    if (listagem.tipo === 'erro') {
      return listagem.resultado
    }
    const limite = argumentos.limiteDeResultados ?? this.limitePadraoDeResultados
    const { linhasEncontradas, houveMais } = await this.buscarEmArquivos(
      listagem.arquivos,
      regex.expressao,
      limite,
    )
    if (linhasEncontradas.length === 0) {
      return { tipo: 'sucesso', saida: 'Nenhuma ocorrência encontrada.' }
    }
    const corpo = linhasEncontradas.join('\n')
    const saidaComAviso = houveMais
      ? `${corpo}\n\n[RESULTADOS TRUNCADOS: limite de ${limite} ocorrências atingido. Refine "padrao", "caminho" ou "glob".]`
      : corpo
    return { tipo: 'sucesso', saida: truncarSaidaDaFerramenta(saidaComAviso, this.limiteDeSaida) }
  }

  private async listarArquivosCandidatos(
    caminho: string,
    glob?: string,
  ): Promise<
    | { readonly tipo: 'ok'; readonly arquivos: readonly string[] }
    | { readonly tipo: 'erro'; readonly resultado: ResultadoDaFerramenta }
  > {
    try {
      const todos = await this.sistemaDeArquivos.listar(caminho)
      const deveIgnorar = await carregarFiltroGitignore(this.sistemaDeArquivos)
      const filtroGlob = glob ? compilarGlob(glob) : undefined
      const filtrados = todos
        .filter((arquivo) => !deveIgnorar(arquivo) && !ehArquivoEnvBloqueado(arquivo))
        .filter((arquivo) => !filtroGlob || filtroGlob.test(arquivo))
        .sort()
      return { tipo: 'ok', arquivos: filtrados }
    } catch (erro) {
      if (erro instanceof ArquivoForaDoProjeto) {
        throw erro
      }
      return {
        tipo: 'erro',
        resultado: {
          tipo: 'falha_esperada',
          motivo: `Não foi possível buscar em "${caminho}". Confira o diretório usando listarArquivos.`,
        },
      }
    }
  }

  private async buscarEmArquivos(
    arquivos: readonly string[],
    expressao: RegExp,
    limite: number,
  ): Promise<{ readonly linhasEncontradas: readonly string[]; readonly houveMais: boolean }> {
    const segredos = this.resolvedorDeChaves?.listarSegredosConhecidos() ?? []
    const linhasEncontradas: string[] = []
    for (const arquivo of arquivos) {
      const conteudo = await this.lerTextoComSeguranca(arquivo)
      if (conteudo === undefined) {
        continue
      }
      const atingiuLimite = coletarOcorrenciasNoConteudo(
        conteudo,
        { arquivo, expressao, limite, segredos },
        linhasEncontradas,
      )
      if (atingiuLimite) {
        return { linhasEncontradas, houveMais: true }
      }
    }
    return { linhasEncontradas, houveMais: false }
  }

  private async lerTextoComSeguranca(arquivo: string): Promise<string | undefined> {
    try {
      return await this.sistemaDeArquivos.lerTexto(arquivo)
    } catch {
      return undefined
    }
  }
}
