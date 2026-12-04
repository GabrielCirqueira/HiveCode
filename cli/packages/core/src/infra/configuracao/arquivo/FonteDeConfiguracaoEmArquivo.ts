import { readFile } from 'node:fs/promises'
import { ConfiguracaoInvalida } from '@/dominio/erros/ConfiguracaoInvalida'
import type { ConfiguracaoDoHivecode } from '@/dominio/provedores/Configuracao'
import { validarConfiguracao } from '@/infra/configuracao/arquivo/EsquemaDaConfiguracao'
import type { FonteDeConfiguracao } from '@/portas/provedores/FonteDeConfiguracao'

function ehErroDeArquivoInexistente(erro: unknown): boolean {
  return (
    erro !== null &&
    typeof erro === 'object' &&
    'code' in erro &&
    (erro as { code?: unknown }).code === 'ENOENT'
  )
}

function interpretarJson(conteudo: string, caminho: string): unknown {
  try {
    return JSON.parse(conteudo)
  } catch (erro) {
    const motivo = erro instanceof Error ? erro.message : 'erro de sintaxe desconhecido'
    throw ConfiguracaoInvalida.jsonInvalido(caminho, motivo)
  }
}

export class FonteDeConfiguracaoEmArquivo implements FonteDeConfiguracao {
  constructor(private readonly caminhoDoArquivo: string) {}

  async carregar(): Promise<ConfiguracaoDoHivecode> {
    let conteudo: string
    try {
      conteudo = await readFile(this.caminhoDoArquivo, 'utf8')
    } catch (erro) {
      if (ehErroDeArquivoInexistente(erro)) {
        throw ConfiguracaoInvalida.arquivoNaoEncontrado(this.caminhoDoArquivo)
      }
      throw erro
    }
    const dados = interpretarJson(conteudo, this.caminhoDoArquivo)
    return validarConfiguracao(dados, this.caminhoDoArquivo)
  }
}
