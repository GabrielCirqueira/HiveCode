import { z } from 'zod'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import type { ResultadoDaFerramenta } from '@/dominio/ferramentas/ResultadoDaFerramenta'
import { ehArquivoEnvBloqueado } from '@/infra/ferramentas/suporte/filtroDeArquivosDoProjeto'
import { encontrarLinhaMaisParecida } from '@/infra/ferramentas/suporte/sugerirCaminhosParecidos'
import {
  detectarDependenciasAusentesNoArquivo,
  formatarAvisoDeDependenciasAusentes,
} from '@/infra/ferramentas/suporte/verificarDependenciasDoArquivo'
import type { Ferramenta } from '@/portas/agente/Ferramenta'
import type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

const EsquemaEditarArquivo = z.object({
  caminho: z.string().trim().min(1, 'informe o caminho do arquivo'),
  textoAntigo: z.string().min(1, 'textoAntigo não pode ser vazio'),
  textoNovo: z.string(),
})

export type ArgumentosEditarArquivo = z.infer<typeof EsquemaEditarArquivo>

type NotificacaoDeArquivoAlterado = {
  readonly caminho: string
  readonly conteudoAnterior: string
  readonly conteudoNovo: string
  readonly criado: boolean
}

export type OpcoesFerramentaEditarArquivo = {
  readonly sistemaDeArquivos: SistemaDeArquivos
  readonly foiLidoNaSessao: (caminho: string) => boolean
  readonly aoAntesDeAlterar?: (caminho: string, conteudoAnterior: string) => void | Promise<void>
  readonly aoAlterarArquivo?: (alteracao: NotificacaoDeArquivoAlterado) => void
}

function contarOcorrenciasExatas(conteudo: string, trecho: string): number {
  let contagem = 0
  let posicao = 0
  while (true) {
    const encontrado = conteudo.indexOf(trecho, posicao)
    if (encontrado === -1) {
      return contagem
    }
    contagem += 1
    posicao = encontrado + trecho.length
  }
}

function substituirUnicaOcorrencia(
  conteudo: string,
  textoAntigo: string,
  textoNovo: string,
): string {
  const indice = conteudo.indexOf(textoAntigo)
  return `${conteudo.slice(0, indice)}${textoNovo}${conteudo.slice(indice + textoAntigo.length)}`
}

export class FerramentaEditarArquivo implements Ferramenta<ArgumentosEditarArquivo> {
  readonly nome = 'editarArquivo'
  readonly descricao =
    'Substitui uma ocorrência exata e única de textoAntigo por textoNovo em arquivo já lido na sessão. Ex: {"caminho":"src/a.ts","textoAntigo":"const a = 1","textoNovo":"const a = 2"}.'
  readonly esquema = EsquemaEditarArquivo

  private readonly sistemaDeArquivos: SistemaDeArquivos
  private readonly foiLidoNaSessao: (caminho: string) => boolean
  private readonly aoAntesDeAlterar:
    | ((caminho: string, conteudoAnterior: string) => void | Promise<void>)
    | undefined
  private readonly aoAlterarArquivo: ((alteracao: NotificacaoDeArquivoAlterado) => void) | undefined

  constructor(opcoes: OpcoesFerramentaEditarArquivo) {
    this.sistemaDeArquivos = opcoes.sistemaDeArquivos
    this.foiLidoNaSessao = opcoes.foiLidoNaSessao
    this.aoAntesDeAlterar = opcoes.aoAntesDeAlterar
    this.aoAlterarArquivo = opcoes.aoAlterarArquivo
  }

  async executar(argumentos: ArgumentosEditarArquivo): Promise<ResultadoDaFerramenta> {
    const existe = await this.verificarCaminhoNoProjeto(argumentos.caminho)
    if (ehArquivoEnvBloqueado(argumentos.caminho)) {
      return {
        tipo: 'falha_esperada',
        motivo: `Edição do arquivo "${argumentos.caminho}" bloqueada por segurança.`,
      }
    }
    if (argumentos.textoAntigo === argumentos.textoNovo) {
      return {
        tipo: 'falha_esperada',
        motivo: 'textoNovo é igual a textoAntigo; nenhuma alteração é necessária.',
      }
    }
    if (!this.foiLidoNaSessao(argumentos.caminho)) {
      return {
        tipo: 'falha_esperada',
        motivo: `Leia "${argumentos.caminho}" com lerArquivo antes de editá-lo nesta sessão.`,
      }
    }
    if (!existe) {
      return {
        tipo: 'falha_esperada',
        motivo: `Arquivo "${argumentos.caminho}" não encontrado. Use listarArquivos para conferir o caminho ou escreverArquivo para criá-lo.`,
      }
    }
    return await this.aplicarEdicao(argumentos)
  }

  private async verificarCaminhoNoProjeto(caminho: string): Promise<boolean> {
    try {
      return await this.sistemaDeArquivos.existe(caminho)
    } catch (erro) {
      if (erro instanceof ArquivoForaDoProjeto) {
        throw erro
      }
      return false
    }
  }

  private async aplicarEdicao(argumentos: ArgumentosEditarArquivo): Promise<ResultadoDaFerramenta> {
    const conteudoAtual = await this.sistemaDeArquivos.lerTexto(argumentos.caminho)
    const ocorrencias = contarOcorrenciasExatas(conteudoAtual, argumentos.textoAntigo)
    if (ocorrencias === 0) {
      const dica = encontrarLinhaMaisParecida(conteudoAtual, argumentos.textoAntigo)
      const detalheDica = dica ? ` ${dica}` : ''
      return {
        tipo: 'falha_esperada',
        motivo: `Trecho não encontrado em "${argumentos.caminho}". Releia o arquivo com lerArquivo e copie textoAntigo exatamente como aparece.${detalheDica}`,
      }
    }
    if (ocorrencias > 1) {
      return {
        tipo: 'falha_esperada',
        motivo: `Trecho encontrado ${ocorrencias} vezes em "${argumentos.caminho}". Inclua mais linhas de contexto em textoAntigo para identificar uma única ocorrência.`,
      }
    }
    await this.aoAntesDeAlterar?.(argumentos.caminho, conteudoAtual)
    const conteudoAtualizado = substituirUnicaOcorrencia(
      conteudoAtual,
      argumentos.textoAntigo,
      argumentos.textoNovo,
    )
    await this.sistemaDeArquivos.escreverTexto(argumentos.caminho, conteudoAtualizado)
    this.aoAlterarArquivo?.({
      caminho: argumentos.caminho,
      conteudoAnterior: conteudoAtual,
      conteudoNovo: conteudoAtualizado,
      criado: false,
    })
    const ausentes = await detectarDependenciasAusentesNoArquivo(
      this.sistemaDeArquivos,
      argumentos.caminho,
      conteudoAtualizado,
    )
    const aviso = formatarAvisoDeDependenciasAusentes(ausentes)
    return {
      tipo: 'sucesso',
      saida: `Arquivo "${argumentos.caminho}" editado com sucesso.${aviso}`,
    }
  }
}
