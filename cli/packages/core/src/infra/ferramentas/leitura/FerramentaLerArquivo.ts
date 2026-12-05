import { z } from 'zod'
import { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
import type { ResultadoDaFerramenta } from '@/dominio/ferramentas/ResultadoDaFerramenta'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import { sugerirCaminhosNoDiretorioPai } from '@/infra/ferramentas/suporte/sugerirCaminhosParecidos'
import {
  TAMANHO_MAXIMO_DA_SAIDA,
  truncarSaidaDaFerramenta,
} from '@/infra/ferramentas/suporte/truncarSaidaDaFerramenta'
import type { Ferramenta } from '@/portas/agente/Ferramenta'
import type { ResolvedorDeChaves } from '@/portas/provedores/ResolvedorDeChaves'
import type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

const EsquemaLerArquivo = z.object({
  caminho: z.string().trim().min(1, 'informe o caminho do arquivo'),
  linhaInicial: z.number().int().positive().optional(),
  linhaFinal: z.number().int().positive().optional(),
})

export type ArgumentosLerArquivo = z.infer<typeof EsquemaLerArquivo>

export type OpcoesFerramentaLerArquivo = {
  readonly sistemaDeArquivos: SistemaDeArquivos
  readonly resolvedorDeChaves?: ResolvedorDeChaves
  readonly limiteDeSaida?: number
  readonly aoLerArquivo?: (caminho: string) => void
}

const SUFIXOS_ENV_PERMITIDOS = ['.env.example', '.env.sample', '.env.template']

function ehArquivoEnvBloqueado(caminho: string): boolean {
  const nome = caminho.replaceAll('\\', '/').split('/').pop()?.toLowerCase() ?? ''
  if (SUFIXOS_ENV_PERMITIDOS.includes(nome)) {
    return false
  }
  return nome === '.env' || nome.startsWith('.env.')
}

function formatarFaixaDeLinhas(
  conteudo: string,
  linhaInicial?: number,
  linhaFinal?: number,
): string {
  const linhas = conteudo.split(/\r?\n/)
  const inicio = Math.max(1, linhaInicial ?? 1)
  const fim = Math.min(linhas.length, linhaFinal ?? linhas.length)
  if (inicio > linhas.length) {
    return `[Arquivo possui ${linhas.length} linha(s); faixa inicial ${inicio} está além do fim.]`
  }
  const trecho: string[] = []
  for (let numero = inicio; numero <= fim; numero++) {
    trecho.push(`${numero} | ${linhas[numero - 1] ?? ''}`)
  }
  return trecho.join('\n')
}

export class FerramentaLerArquivo implements Ferramenta<ArgumentosLerArquivo> {
  readonly nome = 'lerArquivo'
  readonly descricao =
    'Lê um arquivo do projeto com faixa opcional de linhas (1-based). Ex: {"caminho":"src/index.ts","linhaInicial":1,"linhaFinal":50}.'
  readonly esquema = EsquemaLerArquivo

  private readonly sistemaDeArquivos: SistemaDeArquivos
  private readonly resolvedorDeChaves: ResolvedorDeChaves | undefined
  private readonly limiteDeSaida: number
  private readonly aoLerArquivo: ((caminho: string) => void) | undefined

  constructor(opcoes: OpcoesFerramentaLerArquivo) {
    this.sistemaDeArquivos = opcoes.sistemaDeArquivos
    this.resolvedorDeChaves = opcoes.resolvedorDeChaves
    this.limiteDeSaida = opcoes.limiteDeSaida ?? TAMANHO_MAXIMO_DA_SAIDA
    this.aoLerArquivo = opcoes.aoLerArquivo
  }

  async executar(argumentos: ArgumentosLerArquivo): Promise<ResultadoDaFerramenta> {
    if (ehArquivoEnvBloqueado(argumentos.caminho)) {
      return {
        tipo: 'falha_esperada',
        motivo: `Leitura do arquivo "${argumentos.caminho}" bloqueada por segurança para evitar exposição de segredos.`,
      }
    }
    if (
      argumentos.linhaInicial !== undefined &&
      argumentos.linhaFinal !== undefined &&
      argumentos.linhaFinal < argumentos.linhaInicial
    ) {
      return {
        tipo: 'falha_esperada',
        motivo: `Faixa inválida: linhaFinal (${argumentos.linhaFinal}) é menor que linhaInicial (${argumentos.linhaInicial}).`,
      }
    }
    const conteudo = await this.lerComTratamento(argumentos.caminho)
    if (typeof conteudo !== 'string') {
      return conteudo
    }
    const numerado = formatarFaixaDeLinhas(conteudo, argumentos.linhaInicial, argumentos.linhaFinal)
    const segredos = this.resolvedorDeChaves?.listarSegredosConhecidos() ?? []
    const sanitizado = ocultarSegredos(numerado, segredos)
    this.aoLerArquivo?.(argumentos.caminho)
    return {
      tipo: 'sucesso',
      saida: truncarSaidaDaFerramenta(sanitizado, this.limiteDeSaida),
    }
  }

  private async lerComTratamento(caminho: string): Promise<string | ResultadoDaFerramenta> {
    try {
      return await this.sistemaDeArquivos.lerTexto(caminho)
    } catch (erro) {
      if (erro instanceof ArquivoForaDoProjeto) {
        throw erro
      }
      const sugestao = await sugerirCaminhosNoDiretorioPai(this.sistemaDeArquivos, caminho)
      const sufixo = sugestao
        ? `; ${sugestao}.`
        : '. Verifique se o arquivo existe usando listarArquivos.'
      return {
        tipo: 'falha_esperada',
        motivo: `Não foi possível ler "${caminho}"${sufixo}`,
      }
    }
  }
}
