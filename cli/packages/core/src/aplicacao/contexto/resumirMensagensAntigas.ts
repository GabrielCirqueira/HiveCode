import type { Mensagem } from '@/dominio/conversa/Mensagem'

const LIMITE_DE_TRECHO_NO_RESUMO = 120
const MAXIMO_DE_ITENS_NO_RESUMO = 12

export type PartesDoHistorico = {
  readonly sistema: readonly Mensagem[]
  readonly compactaveis: readonly Mensagem[]
  readonly recentesProtegidas: readonly Mensagem[]
}

export function separarPartesDoHistorico(
  mensagens: readonly Mensagem[],
  quantidadeRecenteProtegida: number,
): PartesDoHistorico {
  let indiceInicioNaoSistema = 0
  while (
    indiceInicioNaoSistema < mensagens.length &&
    mensagens[indiceInicioNaoSistema]?.papel === 'sistema'
  ) {
    indiceInicioNaoSistema += 1
  }
  const sistema = mensagens.slice(0, indiceInicioNaoSistema)
  const restante = mensagens.slice(indiceInicioNaoSistema)
  if (restante.length <= quantidadeRecenteProtegida) {
    return { sistema, compactaveis: [], recentesProtegidas: restante }
  }
  let corte = restante.length - quantidadeRecenteProtegida
  while (corte > 0 && restante[corte]?.papel === 'ferramenta') {
    corte -= 1
  }
  return {
    sistema,
    compactaveis: restante.slice(0, corte),
    recentesProtegidas: restante.slice(corte),
  }
}

function resumirUmaMensagem(mensagem: Mensagem): string {
  const textoLimpo = mensagem.conteudo.replace(/\s+/g, ' ').trim()
  const trecho =
    textoLimpo.length > LIMITE_DE_TRECHO_NO_RESUMO
      ? `${textoLimpo.slice(0, LIMITE_DE_TRECHO_NO_RESUMO)}...`
      : textoLimpo
  if (mensagem.chamadasDeFerramenta && mensagem.chamadasDeFerramenta.length > 0) {
    const nomes = mensagem.chamadasDeFerramenta.map((item) => item.nome).join(', ')
    return `- assistente usou ferramentas (${nomes})${trecho ? `: ${trecho}` : ''}`
  }
  return `- ${mensagem.papel}: ${trecho || '(sem texto)'}`
}

export function resumirMensagensDeFormaDeterministica(mensagens: readonly Mensagem[]): string {
  const selecionadas = mensagens.slice(-MAXIMO_DE_ITENS_NO_RESUMO)
  const linhas = selecionadas.map(resumirUmaMensagem)
  const cabecalho =
    mensagens.length > selecionadas.length
      ? `[Resumo de ${mensagens.length} mensagens anteriores (${selecionadas.length} mais relevantes)]`
      : `[Resumo de ${mensagens.length} mensagens anteriores]`
  return `${cabecalho}\n${linhas.join('\n')}`
}
