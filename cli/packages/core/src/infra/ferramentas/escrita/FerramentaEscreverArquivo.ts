import { z } from 'zod'
import { ArquivoForaDoProjeto } from '../../../dominio/erros/ArquivoForaDoProjeto'
import type { EstadoAnteriorDeArquivo } from '../../../dominio/ferramentas/AlteracaoDeArquivo'
import type { ResultadoDaFerramenta } from '../../../dominio/ferramentas/ResultadoDaFerramenta'
import type { Ferramenta } from '../../../portas/agente/Ferramenta'
import type { SistemaDeArquivos } from '../../../portas/sistema/SistemaDeArquivos'
import { ehArquivoEnvBloqueado } from '../suporte/filtroDeArquivosDoProjeto'

const EsquemaEscreverArquivo = z.object({
  caminho: z.string().trim().min(1, 'informe o caminho do arquivo'),
  conteudo: z.string(),
})

export type ArgumentosEscreverArquivo = z.infer<typeof EsquemaEscreverArquivo>

export type OpcoesFerramentaEscreverArquivo = {
  readonly sistemaDeArquivos: SistemaDeArquivos
  readonly aoAntesDeAlterar?: (
    caminho: string,
    estadoAnterior: EstadoAnteriorDeArquivo,
  ) => void | Promise<void>
  readonly aoEscreverArquivo?: (caminho: string) => void
}

export class FerramentaEscreverArquivo implements Ferramenta<ArgumentosEscreverArquivo> {
  readonly nome = 'escreverArquivo'
  readonly descricao =
    'Cria um novo arquivo ou substitui todo o conteúdo de um arquivo existente dentro do projeto. Ex: {"caminho":"src/novo.ts","conteudo":"export const x = 1\\n"}.'
  readonly esquema = EsquemaEscreverArquivo

  private readonly sistemaDeArquivos: SistemaDeArquivos
  private readonly aoAntesDeAlterar:
    | ((caminho: string, estadoAnterior: EstadoAnteriorDeArquivo) => void | Promise<void>)
    | undefined
  private readonly aoEscreverArquivo: ((caminho: string) => void) | undefined

  constructor(opcoes: OpcoesFerramentaEscreverArquivo) {
    this.sistemaDeArquivos = opcoes.sistemaDeArquivos
    this.aoAntesDeAlterar = opcoes.aoAntesDeAlterar
    this.aoEscreverArquivo = opcoes.aoEscreverArquivo
  }

  async executar(argumentos: ArgumentosEscreverArquivo): Promise<ResultadoDaFerramenta> {
    const existia = await this.verificarExistenciaComSeguranca(argumentos.caminho)
    if (ehArquivoEnvBloqueado(argumentos.caminho)) {
      return {
        tipo: 'falha_esperada',
        motivo: `Escrita no arquivo "${argumentos.caminho}" bloqueada por segurança.`,
      }
    }
    const estadoAnterior: EstadoAnteriorDeArquivo = existia
      ? { existia: true, conteudo: await this.sistemaDeArquivos.lerTexto(argumentos.caminho) }
      : { existia: false }
    await this.aoAntesDeAlterar?.(argumentos.caminho, estadoAnterior)
    await this.sistemaDeArquivos.escreverTexto(argumentos.caminho, argumentos.conteudo)
    this.aoEscreverArquivo?.(argumentos.caminho)
    const acao = existia ? 'substituído' : 'criado'
    return {
      tipo: 'sucesso',
      saida: `Arquivo "${argumentos.caminho}" ${acao} com sucesso.`,
    }
  }

  private async verificarExistenciaComSeguranca(caminho: string): Promise<boolean> {
    try {
      return await this.sistemaDeArquivos.existe(caminho)
    } catch (erro) {
      if (erro instanceof ArquivoForaDoProjeto) {
        throw erro
      }
      return false
    }
  }
}
