export type { ChamadaDeFerramenta } from './dominio/ChamadaDeFerramenta'
export type {
  ConfiguracaoDeProvedor,
  ConfiguracaoDoHivecode,
  PoliticaDePrivacidade,
  TipoDeCota,
} from './dominio/Configuracao'
export type {
  ContextoDeExecucao,
  OpcoesDeExecucaoDeComando,
  ResultadoDeComando,
} from './dominio/ContextoDeExecucao'
export type {
  DefinicaoDeFerramenta,
  PedidoDeConversa,
  RespostaDeConversa,
  UsoDeTokens,
} from './dominio/Conversa'
export type { EventoDoAgente } from './dominio/EventoDoAgente'
export { ArquivoForaDoProjeto } from './dominio/erros/ArquivoForaDoProjeto'
export { ChaveDeProvedorInvalida } from './dominio/erros/ChaveDeProvedorInvalida'
export { ErroDoHivecode } from './dominio/erros/ErroDoHivecode'
export { LimiteDePassosExcedido } from './dominio/erros/LimiteDePassosExcedido'
export { LimiteDoProvedorAtingido } from './dominio/erros/LimiteDoProvedorAtingido'
export { NenhumProvedorDisponivel } from './dominio/erros/NenhumProvedorDisponivel'
export type { Mensagem, PapelDaMensagem } from './dominio/Mensagem'
export type { DecisaoDeAprovacao, PedidoDeAprovacao } from './dominio/Permissao'
export type { RegistroDeUso, ResultadoDoUso } from './dominio/RegistroDeUso'
export type { ResultadoDaFerramenta } from './dominio/ResultadoDaFerramenta'
export type { ResumoDeSessao, Sessao } from './dominio/Sessao'
export type { BarramentoDeEventos, OuvinteDeEvento } from './portas/BarramentoDeEventos'
export type { ClienteDeProvedor } from './portas/ClienteDeProvedor'
export type { ExecutorDeComandos } from './portas/ExecutorDeComandos'
export type { Ferramenta } from './portas/Ferramenta'
export type { FonteDeConfiguracao } from './portas/FonteDeConfiguracao'
export type { RegistradorDeUso } from './portas/RegistradorDeUso'
export type { Relogio } from './portas/Relogio'
export type { RepositorioDeSessao } from './portas/RepositorioDeSessao'
export type { SistemaDeArquivos } from './portas/SistemaDeArquivos'
export type { SolicitadorDeAprovacao } from './portas/SolicitadorDeAprovacao'

export const VERSAO_DO_HIVECODE = '0.1.0'
