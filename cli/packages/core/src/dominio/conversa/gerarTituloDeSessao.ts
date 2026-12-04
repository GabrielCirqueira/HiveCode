import type { Mensagem } from '@/dominio/conversa/Mensagem'

const TITULO_PADRAO = 'Nova sessão'
const LIMITE_PADRAO_DE_TITULO = 60

function removerBlocosDeArquivo(texto: string): string {
  return texto.replace(/<arquivo\b[^>]*>[\s\S]*?<\/arquivo>/g, ' ')
}

export function gerarTituloDeSessao(
  mensagens: readonly Mensagem[],
  limiteDeCaracteres = LIMITE_PADRAO_DE_TITULO,
): string {
  const primeiraDoUsuario = mensagens.find((mensagem) => mensagem.papel === 'usuario')
  if (!primeiraDoUsuario) {
    return TITULO_PADRAO
  }
  const limpo = removerBlocosDeArquivo(primeiraDoUsuario.conteudo).replace(/\s+/g, ' ').trim()
  if (limpo.length === 0) {
    return TITULO_PADRAO
  }
  if (limpo.length <= limiteDeCaracteres) {
    return limpo
  }
  return `${limpo.slice(0, Math.max(1, limiteDeCaracteres - 1)).trimEnd()}…`
}
