import { type EventoDoAgente, tratarEventoDoAgente, VERSAO_DO_HIVECODE } from '@hivecode/core'

export function obterTituloDaInterface(): string {
  return `Hivecode ${VERSAO_DO_HIVECODE}`
}

export function formatarEventoParaExibicao(evento: EventoDoAgente): string {
  return tratarEventoDoAgente(evento, {
    TextoRecebido: (e) => e.trecho,
    FerramentaIniciada: (e) => `[ferramenta] iniciando ${e.nome}`,
    FerramentaConcluida: (e) => `[ferramenta] ${e.nome} ${e.sucesso ? 'concluída' : 'falhou'}`,
    ProvedorTrocado: (e) => `[pool] provedor trocado de ${e.de} para ${e.para}`,
    AprovacaoSolicitada: (e) => `[aprovação] ${e.acao}: ${e.detalhe}`,
    ErroOcorrido: (e) => `[erro] ${e.mensagem}`,
  })
}
