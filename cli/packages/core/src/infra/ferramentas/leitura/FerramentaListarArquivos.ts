import { z } from 'zod'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import type { ResultadoDaFerramenta } from '@/dominio/ferramentas/ResultadoDaFerramenta'
import { criarFiltroGitignore } from '@/infra/ferramentas/suporte/filtroGitignore'
import { sugerirCaminhosNoDiretorioPai } from '@/infra/ferramentas/suporte/sugerirCaminhosParecidos'
import {
  TAMANHO_MAXIMO_DA_SAIDA,
  truncarSaidaDaFerramenta,
} from '@/infra/ferramentas/suporte/truncarSaidaDaFerramenta'
import type { Ferramenta } from '@/portas/agente/Ferramenta'
import type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

const LIMITE_PADRAO_DE_ARQUIVOS = 200

const EsquemaListarArquivos = z.object({
  caminho: z.string().trim().min(1).optional(),
  limiteDeArquivos: z.number().int().positive().max(2_000).optional(),
})

export type ArgumentosListarArquivos = z.infer<typeof EsquemaListarArquivos>

export type OpcoesFerramentaListarArquivos = {
  readonly sistemaDeArquivos: SistemaDeArquivos
  readonly limitePadraoDeArquivos?: number
  readonly limiteDeSaida?: number
}

export class FerramentaListarArquivos implements Ferramenta<ArgumentosListarArquivos> {
  readonly nome = 'listarArquivos'
  readonly descricao =
    'Lista os arquivos do projeto respeitando .gitignore. Ex: {"caminho":"src","limiteDeArquivos":100}.'
  readonly esquema = EsquemaListarArquivos

  private readonly sistemaDeArquivos: SistemaDeArquivos
  private readonly limitePadraoDeArquivos: number
  private readonly limiteDeSaida: number

  constructor(opcoes: OpcoesFerramentaListarArquivos) {
    this.sistemaDeArquivos = opcoes.sistemaDeArquivos
    this.limitePadraoDeArquivos = opcoes.limitePadraoDeArquivos ?? LIMITE_PADRAO_DE_ARQUIVOS
    this.limiteDeSaida = opcoes.limiteDeSaida ?? TAMANHO_MAXIMO_DA_SAIDA
  }

  async executar(argumentos: ArgumentosListarArquivos): Promise<ResultadoDaFerramenta> {
    const caminhoAlvo = argumentos.caminho ?? '.'
    const resultadoListagem = await this.listarComTratamento(caminhoAlvo)
    if (resultadoListagem.tipo === 'erro') {
      return resultadoListagem.resultado
    }
    const conteudoGitignore = await this.lerGitignoreSeExistir()
    const deveIgnorar = criarFiltroGitignore(conteudoGitignore)
    const filtrados = resultadoListagem.arquivos.filter((caminho) => !deveIgnorar(caminho))
    if (filtrados.length === 0) {
      return await this.tratarListaVazia(caminhoAlvo)
    }
    const limite = argumentos.limiteDeArquivos ?? this.limitePadraoDeArquivos
    const exibidos = filtrados.slice(0, limite)
    const corpo = exibidos.join('\n')
    const saidaComAviso =
      filtrados.length > limite
        ? `${corpo}\n\n[LISTA TRUNCADA: exibidos ${exibidos.length} de ${filtrados.length} arquivos. Informe um subdiretório em "caminho" para refinar.]`
        : corpo
    return {
      tipo: 'sucesso',
      saida: truncarSaidaDaFerramenta(saidaComAviso, this.limiteDeSaida),
    }
  }

  private async tratarListaVazia(caminhoAlvo: string): Promise<ResultadoDaFerramenta> {
    if (caminhoAlvo !== '.' && !(await this.sistemaDeArquivos.existe(caminhoAlvo))) {
      const sugestao = await sugerirCaminhosNoDiretorioPai(this.sistemaDeArquivos, caminhoAlvo)
      const sufixo = sugestao ? `; ${sugestao}.` : '.'
      return { tipo: 'falha_esperada', motivo: `Diretório "${caminhoAlvo}" não existe${sufixo}` }
    }
    return { tipo: 'sucesso', saida: '(nenhum arquivo encontrado)' }
  }

  private async lerGitignoreSeExistir(): Promise<string> {
    try {
      const existe = await this.sistemaDeArquivos.existe('.gitignore')
      if (!existe) {
        return ''
      }
      return await this.sistemaDeArquivos.lerTexto('.gitignore')
    } catch {
      return ''
    }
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
      const sufixo = sugestao ? `; ${sugestao}.` : '. Verifique se o diretório existe no projeto.'
      return {
        tipo: 'erro',
        resultado: {
          tipo: 'falha_esperada',
          motivo: `Não foi possível listar "${caminho}"${sufixo}`,
        },
      }
    }
  }
}
