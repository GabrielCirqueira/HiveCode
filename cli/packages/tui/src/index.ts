import {
  type EventoDoAgente,
  formatarMensagemDeTrocaDeProvedor,
  tratarEventoDoAgente,
  VERSAO_DO_HIVECODE,
} from '@hivecode/core'

export type { IoDeAbertura } from '@tui/abertura/IoDeAbertura'
export { AplicacaoTui, type PropriedadesDaAplicacaoTui } from '@tui/componentes/AplicacaoTui'
export { BlocoDeCodigo, type PropriedadesDoBlocoDeCodigo } from '@tui/componentes/BlocoDeCodigo'
export {
  ConteudoMarkdown,
  type PropriedadesDoConteudoMarkdown,
} from '@tui/componentes/ConteudoMarkdown'
export {
  type PropriedadesDoResumoDeEdicoes,
  ResumoDeEdicoes,
} from '@tui/componentes/ResumoDeEdicoes'
export {
  type PropriedadesDaTabelaMarkdown,
  TabelaMarkdown,
} from '@tui/componentes/TabelaMarkdown'
export {
  type PropriedadesDoVisualizadorDeDiff,
  VisualizadorDeDiff,
} from '@tui/componentes/VisualizadorDeDiff'
export {
  criarEstiloVisualDeDiff,
  type EstiloVisualDeDiff,
} from '@tui/diff/criarEstiloDeSintaxeDoTema'
export {
  type AlteracaoVisualDeArquivo,
  type EntradaDeDiffDeArquivo,
  gerarAlteracaoVisualDeArquivo,
  inferirTipoDeArquivo,
  type ModoDeDiff,
  type ResumoDeArquivoAlterado,
  type ResumoDeArquivosAlterados,
  resumirArquivosAlterados,
} from '@tui/diff/gerarDiffDeArquivo'
export type { ResultadoDeEnvioDaTui } from '@tui/estado/aplicarResultadoDeEnvio'
export {
  type AcaoDaInterface,
  criarEstadoInicialDaInterface,
  type EstadoDaInterface,
  type ItemDeConversa,
  type OpcoesIniciaisDaInterface,
  reduzirEstadoDaInterface,
  type TipoDeItemDeConversa,
} from '@tui/estado/EstadoDaInterface'
export { hidratarItensDaSessao } from '@tui/estado/hidratarItensDaSessao'
export { type AberturaDaTui, iniciarTui, type OpcoesParaIniciarTui } from '@tui/iniciarTui'
export {
  calcularLayoutDoTerminal,
  type DimensoesDoTerminal,
  type LayoutDoTerminal,
} from '@tui/layout/calcularLayoutDoTerminal'
export {
  analisarInlineMarkdown,
  type SegmentoInlineMarkdown,
} from '@tui/markdown/analisarInlineMarkdown'
export { analisarMarkdown, type BlocoDeMarkdown } from '@tui/markdown/analisarMarkdown'
export {
  destacarBlocoDeCodigo,
  destacarLinhaDeCodigo,
  type TipoDeTokenDeCodigo,
  type TokenDeCodigo,
} from '@tui/markdown/destacarCodigo'
export {
  formatarTabelaMarkdown,
  type TabelaFormatada,
} from '@tui/markdown/formatarTabelaMarkdown'
export {
  detectarCapacidadesDoTerminal,
  detectarModoDeCor,
  detectarSuporteUnicode,
  detectarTemaSugerido,
} from '@tui/temas/detectarTerminal'
export { obterIconesDoTerminal } from '@tui/temas/iconesDoTerminal'
export {
  alternarNomeDoTema,
  normalizarNomeDoTema,
  obterTema,
} from '@tui/temas/obterTema'
export type {
  AmbienteDoTerminal,
  CapacidadesDoTerminal,
  CaracteresDeBorda,
  ConjuntoDeIcones,
  EstiloDeBordaDoTema,
  EstiloDeRotulo,
  FamiliaDoTema,
  FormaDasBordas,
  ModoDeCorDoTerminal,
  NomeDoTema,
  PaletaDeCores,
  TemaDoHivecode,
  VarianteDoTema,
} from '@tui/temas/TemaDoHivecode'

export function obterTituloDaInterface(): string {
  return `Hivecode ${VERSAO_DO_HIVECODE}`
}

export function formatarEventoParaExibicao(evento: EventoDoAgente): string {
  return tratarEventoDoAgente(evento, {
    TextoRecebido: (e) => e.trecho,
    RespostaReiniciada: () => '[pool] resposta reiniciada',
    ProvedorEmUso: (e) => `[pool] usando ${e.provedorId} (${e.modelo})`,
    FerramentaIniciada: (e) => `[ferramenta] iniciando ${e.nome}`,
    FerramentaConcluida: (e) =>
      e.sucesso
        ? `[ferramenta] ${e.nome} concluída`
        : e.motivo
          ? `[ferramenta] ✗ ${e.nome}: ${e.motivo}`
          : `[ferramenta] ${e.nome} falhou`,
    ProvedorTrocado: (e) => `[pool] ${formatarMensagemDeTrocaDeProvedor(e)}`,
    AprovacaoSolicitada: (e) => `[aprovação] ${e.acao}: ${e.detalhe}`,
    ArquivoAlterado: (e) => `[diff] ${e.caminho} (${e.criado ? 'criado' : 'editado'})`,
    ErroOcorrido: (e) => `[erro] ${e.mensagem}`,
  })
}
