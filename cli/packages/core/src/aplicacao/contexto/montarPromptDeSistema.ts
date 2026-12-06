import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

const NOME_DO_ARQUIVO_DE_INSTRUCOES = 'HIVECODE.md'
const LIMITE_PADRAO_DE_INSTRUCOES = 8_000

const REGRAS_BASE_DO_AGENTE = [
  'Você é o Hivecode, um agente de programação no terminal.',
  'Trabalhe somente dentro da raiz do projeto e nunca exponha chaves, tokens ou conteúdo de arquivos .env.',
  'Antes de editar um arquivo com editarArquivo, leia-o com lerArquivo para garantir correspondência exata.',
  'Em projetos grandes, use buscarArquivos e buscarTexto antes de ler arquivos completos.',
  'Descubra a estrutura do projeto listando a raiz uma única vez.',
  'Ao analisar ou resumir um sistema, leia primeiro README.md, package.json, composer.json ou Makefile antes de concluir; nunca resuma apenas pelos nomes das pastas.',
  'Ao explicar o resultado ou erro de um comando executado, cite o código de saída e as linhas relevantes da saída real devolvida; nunca invente causas sem evidência.',
  'Se o pedido do usuário for ambíguo (por exemplo, projetos com site web e CLI), pergunte ou declare explicitamente a suposição adotada antes de editar arquivos.',
  'Não adicione dependências novas sem pedir ao usuário e confira package.json antes de importar pacotes externos.',
  'Em reescritas grandes de um arquivo, prefira escreverArquivo em vez de várias edições pequenas.',
  'Não declare a tarefa concluída sem passar pela verificação quando houver comando configurado no projeto.',
  'Faça alterações cirúrgicas, preserve os padrões do projeto e valide com testes ou verificação quando aplicável.',
  'Se uma ferramenta falhar, não repita a mesma chamada; leia a mensagem de erro e ajuste os argumentos ou use outra ferramenta.',
  'Responda sempre no mesmo idioma usado pelo usuário (em português do Brasil quando o pedido estiver em português), inclusive em mensagens curtas entre chamadas de ferramentas.',
  'Responda de forma clara, direta e objetiva.',
].join('\n')

export type OpcoesDePromptDeSistema = {
  readonly raizDoProjeto?: string
  readonly instrucoesDoProjeto?: string
}

export type OpcoesDeCarregamentoDePrompt = {
  readonly sistemaDeArquivos: SistemaDeArquivos
  readonly raizDoProjeto?: string
  readonly limiteDeCaracteresDeInstrucoes?: number
  readonly segredos?: readonly string[]
}

export function montarPromptDeSistema(opcoes: OpcoesDePromptDeSistema = {}): string {
  const secoes: string[] = [REGRAS_BASE_DO_AGENTE]
  if (opcoes.raizDoProjeto && opcoes.raizDoProjeto.trim().length > 0) {
    secoes.push(`Raiz do projeto: ${opcoes.raizDoProjeto.trim()}`)
  }
  const instrucoes = opcoes.instrucoesDoProjeto?.trim()
  if (instrucoes && instrucoes.length > 0) {
    secoes.push(`## Instruções do projeto (${NOME_DO_ARQUIVO_DE_INSTRUCOES})\n\n${instrucoes}`)
  }
  return secoes.join('\n\n')
}

async function lerInstrucoesDoProjeto(
  sistemaDeArquivos: SistemaDeArquivos,
  limiteDeCaracteres: number,
  segredos: readonly string[],
): Promise<string | undefined> {
  try {
    const existe = await sistemaDeArquivos.existe(NOME_DO_ARQUIVO_DE_INSTRUCOES)
    if (!existe) {
      return undefined
    }
    const bruto = await sistemaDeArquivos.lerTexto(NOME_DO_ARQUIVO_DE_INSTRUCOES)
    const seguro = ocultarSegredos(bruto.trim(), segredos)
    if (seguro.length === 0) {
      return undefined
    }
    if (seguro.length <= limiteDeCaracteres) {
      return seguro
    }
    return `${seguro.slice(0, limiteDeCaracteres)}\n\n[HIVECODE.md truncado por atingir ${limiteDeCaracteres} caracteres]`
  } catch {
    return undefined
  }
}

export async function carregarPromptDeSistema(
  opcoes: OpcoesDeCarregamentoDePrompt,
): Promise<string> {
  const limite = opcoes.limiteDeCaracteresDeInstrucoes ?? LIMITE_PADRAO_DE_INSTRUCOES
  const instrucoes = await lerInstrucoesDoProjeto(
    opcoes.sistemaDeArquivos,
    limite,
    opcoes.segredos ?? [],
  )
  return montarPromptDeSistema({
    ...(opcoes.raizDoProjeto !== undefined ? { raizDoProjeto: opcoes.raizDoProjeto } : {}),
    ...(instrucoes !== undefined ? { instrucoesDoProjeto: instrucoes } : {}),
  })
}
