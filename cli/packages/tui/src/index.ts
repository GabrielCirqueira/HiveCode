import { type EventoDoAgente, tratarEventoDoAgente, VERSAO_DO_HIVECODE } from '@hivecode/core'

export {
  AplicacaoTui,
  type PropriedadesDaAplicacaoTui,
} from '@tui/componentes/AplicacaoTui'
export {
  type AcaoDaInterface,
  criarEstadoInicialDaInterface,
  type EstadoDaInterface,
  type ItemDeConversa,
  type OpcoesIniciaisDaInterface,
  reduzirEstadoDaInterface,
  type TipoDeItemDeConversa,
} from '@tui/estado/EstadoDaInterface'
export type { ResultadoDeEnvioDaTui } from '@tui/estado/useEstadoDaConversa'
export { iniciarTui, type OpcoesParaIniciarTui } from '@tui/iniciarTui'
export {
  calcularLayoutDoTerminal,
  type DimensoesDoTerminal,
  type LayoutDoTerminal,
} from '@tui/layout/calcularLayoutDoTerminal'
export {
  detectarCapacidadesDoTerminal,
  detectarModoDeCor,
  detectarSuporteUnicode,
  detectarTemaSugerido,
} from '@tui/temas/detectarTerminal'
export { obterIconesDoTerminal } from '@tui/temas/iconesDoTerminal'
export { alternarNomeDoTema, obterTema } from '@tui/temas/obterTema'
export type {
  AmbienteDoTerminal,
  CapacidadesDoTerminal,
  ConjuntoDeIcones,
  EstiloDeBordaDoTema,
  ModoDeCorDoTerminal,
  NomeDoTema,
  PaletaDeCores,
  TemaDoHivecode,
} from '@tui/temas/TemaDoHivecode'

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