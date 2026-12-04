export { HistoricoDeAlteracoes } from './aplicacao/agente/HistoricoDeAlteracoes'
export {
  type DependenciasDoLoop,
  LIMITE_DE_PASSOS,
  LoopDoAgente,
  type OpcoesDeExecucaoDoLoop,
  type ResultadoDoLoop,
} from './aplicacao/agente/LoopDoAgente'
export { RegistroDeFerramentas } from './aplicacao/agente/RegistroDeFerramentas'
export {
  AvaliadorDePermissao,
  type OpcoesDoAvaliadorDePermissao,
} from './aplicacao/permissoes/AvaliadorDePermissao'
export {
  type DependenciasDoPool,
  type EntradaDeProvedorNoPool,
  LIMITE_MAXIMO_DE_TENTATIVAS,
  PoolDeProvedores,
} from './aplicacao/pool/PoolDeProvedores'
export type {
  AlteracaoDeArquivo,
  ArquivoDesfeito,
  EstadoAnteriorDeArquivo,
  ResultadoDeDesfazer,
} from './dominio/AlteracaoDeArquivo'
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
export type { EstadoDoProvedor, ResumoDeEstadoDoProvedor } from './dominio/EstadoDoProvedor'
export type { EventoDoAgente } from './dominio/EventoDoAgente'
export { ArquivoForaDoProjeto } from './dominio/erros/ArquivoForaDoProjeto'
export { ChaveDeProvedorInvalida } from './dominio/erros/ChaveDeProvedorInvalida'
export { ConfiguracaoInvalida } from './dominio/erros/ConfiguracaoInvalida'
export {
  ErroDeComunicacaoComProvedor,
  type OpcoesDeErroDeComunicacao,
} from './dominio/erros/ErroDeComunicacaoComProvedor'
export { ErroDoHivecode } from './dominio/erros/ErroDoHivecode'
export { LimiteDePassosExcedido } from './dominio/erros/LimiteDePassosExcedido'
export { LimiteDoProvedorAtingido } from './dominio/erros/LimiteDoProvedorAtingido'
export { NenhumProvedorDisponivel } from './dominio/erros/NenhumProvedorDisponivel'
export {
  deveRegistrarNivel,
  type EntradaDeLog,
  type NivelDeLog,
  sanitizarEntradaDeLog,
} from './dominio/Log'
export type { Mensagem, PapelDaMensagem } from './dominio/Mensagem'
export { ocultarSegredos } from './dominio/ocultarSegredos'
export {
  ocultarSegredosEmEvento,
  ocultarSegredosEmMensagem,
} from './dominio/ocultarSegredosEmEstruturas'
export type {
  AcaoDePermissao,
  ConsultaDePermissao,
  DecisaoDeAprovacao,
  PedidoDeAprovacao,
  RegraDePermissao,
  ResultadoDePermissao,
  TipoDeAlvoDePermissao,
} from './dominio/Permissao'
export type {
  RegistroDeUso,
  ResultadoDoUso,
  ResumoDeUsoPorProvedor,
} from './dominio/RegistroDeUso'
export type { ResultadoDaFerramenta } from './dominio/ResultadoDaFerramenta'
export type { ResumoDeSessao, Sessao } from './dominio/Sessao'
export {
  type ConsumidorDeEventos,
  tratarEventoDoAgente,
} from './dominio/tratarEventoDoAgente'
export { analisarArquivoEnv } from './infra/configuracao/analisarArquivoEnv'
export {
  EsquemaDaConfiguracao,
  EsquemaDeProvedor,
  validarConfiguracao,
} from './infra/configuracao/EsquemaDaConfiguracao'
export { FonteDeConfiguracaoEmArquivo } from './infra/configuracao/FonteDeConfiguracaoEmArquivo'
export {
  LeitorDeChavesDeAmbiente,
  type OpcoesDoLeitorDeChaves,
} from './infra/configuracao/LeitorDeChavesDeAmbiente'
export {
  type ArgumentosBuscarArquivos,
  FerramentaBuscarArquivos,
  type OpcoesFerramentaBuscarArquivos,
} from './infra/ferramentas/FerramentaBuscarArquivos'
export {
  type ArgumentosBuscarTexto,
  FerramentaBuscarTexto,
  type OpcoesFerramentaBuscarTexto,
} from './infra/ferramentas/FerramentaBuscarTexto'
export {
  type ArgumentosEditarArquivo,
  FerramentaEditarArquivo,
  type OpcoesFerramentaEditarArquivo,
} from './infra/ferramentas/FerramentaEditarArquivo'
export {
  type ArgumentosEscreverArquivo,
  FerramentaEscreverArquivo,
  type OpcoesFerramentaEscreverArquivo,
} from './infra/ferramentas/FerramentaEscreverArquivo'
export {
  type ArgumentosExecutarComando,
  FerramentaExecutarComando,
  type OpcoesFerramentaExecutarComando,
} from './infra/ferramentas/FerramentaExecutarComando'
export {
  type ArgumentosLerArquivo,
  FerramentaLerArquivo,
  type OpcoesFerramentaLerArquivo,
} from './infra/ferramentas/FerramentaLerArquivo'
export {
  type ArgumentosListarArquivos,
  FerramentaListarArquivos,
  type OpcoesFerramentaListarArquivos,
} from './infra/ferramentas/FerramentaListarArquivos'
export { criarFiltroGitignore } from './infra/ferramentas/filtroGitignore'
export { compilarGlob } from './infra/ferramentas/padraoGlob'
export { RastreadorDeArquivosLidos } from './infra/ferramentas/RastreadorDeArquivosLidos'
export {
  TAMANHO_MAXIMO_DA_SAIDA,
  truncarSaidaDaFerramenta,
} from './infra/ferramentas/truncarSaidaDaFerramenta'
export { AcumuladorDeFluxoSse } from './infra/provedores/AcumuladorDeFluxoSse'
export {
  ClienteOpenAiCompativel,
  type OpcoesDoClienteOpenAi,
} from './infra/provedores/ClienteOpenAiCompativel'
export { extrairResetDeCabecalhos } from './infra/provedores/extrairResetDeCabecalhos'
export { RepositorioDeEstadoEmMemoria } from './infra/provedores/RepositorioDeEstadoEmMemoria'
export {
  BarramentoDeEventosEmMemoria,
  type OpcoesDoBarramentoDeEventos,
} from './infra/sistema/BarramentoDeEventosEmMemoria'
export { ExecutorDeComandosLocal } from './infra/sistema/ExecutorDeComandosLocal'
export {
  lerUltimoLog,
  localizarUltimoLog,
  obterDiretorioPadraoDeLogs,
  type ResultadoDeLeituraDeLog,
} from './infra/sistema/localizarUltimoLog'
export {
  type OpcoesDoRegistradorDeLogs,
  RegistradorDeLogsEmArquivo,
} from './infra/sistema/RegistradorDeLogsEmArquivo'
export { resolverCaminhoSeguro } from './infra/sistema/resolverCaminhoSeguro'
export { SistemaDeArquivosLocal } from './infra/sistema/SistemaDeArquivosLocal'
export { RegistradorDeUsoSqlite } from './infra/uso/RegistradorDeUsoSqlite'
export type { BarramentoDeEventos, OuvinteDeEvento } from './portas/BarramentoDeEventos'
export type { ClienteDeProvedor } from './portas/ClienteDeProvedor'
export type { ExecutorDeComandos } from './portas/ExecutorDeComandos'
export type { Ferramenta } from './portas/Ferramenta'
export type { FonteDeConfiguracao } from './portas/FonteDeConfiguracao'
export type { RegistradorDeLogs } from './portas/RegistradorDeLogs'
export type { RegistradorDeUso } from './portas/RegistradorDeUso'
export type { Relogio } from './portas/Relogio'
export type { RepositorioDeEstadoDosProvedores } from './portas/RepositorioDeEstadoDosProvedores'
export type { RepositorioDeSessao } from './portas/RepositorioDeSessao'
export type { ResolvedorDeChaves } from './portas/ResolvedorDeChaves'
export type { SistemaDeArquivos } from './portas/SistemaDeArquivos'
export type { SolicitadorDeAprovacao } from './portas/SolicitadorDeAprovacao'

export const VERSAO_DO_HIVECODE = '0.1.0'
