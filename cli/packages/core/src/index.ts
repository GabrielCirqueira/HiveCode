export {
  expandirArquivos,
  type OpcoesDeExpansaoDeArquivos,
} from '@/aplicacao/agente/expandirArquivos'
export { HistoricoDeAlteracoes } from '@/aplicacao/agente/HistoricoDeAlteracoes'
export {
  type DependenciasDoLoop,
  LIMITE_DE_PASSOS,
  LoopDoAgente,
  type OpcoesDeExecucaoDoLoop,
  type ResultadoDoLoop,
} from '@/aplicacao/agente/LoopDoAgente'
export { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
export {
  CompactadorDeHistorico,
  type EtapaDeCompactacao,
  type OpcoesDoCompactador,
  type ResultadoDaCompactacao,
} from '@/aplicacao/contexto/CompactadorDeHistorico'
export {
  estimarTokensDaMensagem,
  estimarTokensDoHistorico,
} from '@/aplicacao/contexto/estimarTokensDoHistorico'
export {
  AvaliadorDePermissao,
  type OpcoesDoAvaliadorDePermissao,
} from '@/aplicacao/permissoes/AvaliadorDePermissao'
export {
  type DependenciasDoPool,
  type EntradaDeProvedorNoPool,
  LIMITE_MAXIMO_DE_TENTATIVAS,
  PoolDeProvedores,
} from '@/aplicacao/pool/PoolDeProvedores'
export type { ChamadaDeFerramenta } from '@/dominio/conversa/ChamadaDeFerramenta'
export type {
  DefinicaoDeFerramenta,
  PedidoDeConversa,
  RespostaDeConversa,
  UsoDeTokens,
} from '@/dominio/conversa/Conversa'
export type { Mensagem, PapelDaMensagem } from '@/dominio/conversa/Mensagem'
export type { ResumoDeSessao, Sessao } from '@/dominio/conversa/Sessao'
export { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
export { ChaveDeProvedorInvalida } from '@/dominio/erros/ChaveDeProvedorInvalida'
export { ConfiguracaoInvalida } from '@/dominio/erros/ConfiguracaoInvalida'
export {
  ErroDeComunicacaoComProvedor,
  type OpcoesDeErroDeComunicacao,
} from '@/dominio/erros/ErroDeComunicacaoComProvedor'
export { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'
export { LimiteDePassosExcedido } from '@/dominio/erros/LimiteDePassosExcedido'
export { LimiteDoProvedorAtingido } from '@/dominio/erros/LimiteDoProvedorAtingido'
export { NenhumProvedorDisponivel } from '@/dominio/erros/NenhumProvedorDisponivel'
export type { EventoDoAgente } from '@/dominio/eventos/EventoDoAgente'
export {
  deveRegistrarNivel,
  type EntradaDeLog,
  type NivelDeLog,
  sanitizarEntradaDeLog,
} from '@/dominio/eventos/Log'
export {
  type ConsumidorDeEventos,
  tratarEventoDoAgente,
} from '@/dominio/eventos/tratarEventoDoAgente'
export type {
  AlteracaoDeArquivo,
  ArquivoDesfeito,
  EstadoAnteriorDeArquivo,
  ResultadoDeDesfazer,
} from '@/dominio/ferramentas/AlteracaoDeArquivo'
export type {
  ContextoDeExecucao,
  OpcoesDeExecucaoDeComando,
  ResultadoDeComando,
} from '@/dominio/ferramentas/ContextoDeExecucao'
export type { ResultadoDaFerramenta } from '@/dominio/ferramentas/ResultadoDaFerramenta'
export type {
  ConfiguracaoDeProvedor,
  ConfiguracaoDoHivecode,
  PoliticaDePrivacidade,
  TipoDeCota,
} from '@/dominio/provedores/Configuracao'
export type {
  EstadoDoProvedor,
  ResumoDeEstadoDoProvedor,
} from '@/dominio/provedores/EstadoDoProvedor'
export type {
  RegistroDeUso,
  ResultadoDoUso,
  ResumoDeUsoPorProvedor,
} from '@/dominio/provedores/RegistroDeUso'
export { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
export {
  ocultarSegredosEmEvento,
  ocultarSegredosEmMensagem,
} from '@/dominio/seguranca/ocultarSegredosEmEstruturas'
export type {
  AcaoDePermissao,
  ConsultaDePermissao,
  DecisaoDeAprovacao,
  PedidoDeAprovacao,
  RegraDePermissao,
  ResultadoDePermissao,
  TipoDeAlvoDePermissao,
} from '@/dominio/seguranca/Permissao'
export { analisarArquivoEnv } from '@/infra/configuracao/ambiente/analisarArquivoEnv'
export {
  LeitorDeChavesDeAmbiente,
  type OpcoesDoLeitorDeChaves,
} from '@/infra/configuracao/ambiente/LeitorDeChavesDeAmbiente'
export {
  EsquemaDaConfiguracao,
  EsquemaDeProvedor,
  validarConfiguracao,
} from '@/infra/configuracao/arquivo/EsquemaDaConfiguracao'
export { FonteDeConfiguracaoEmArquivo } from '@/infra/configuracao/arquivo/FonteDeConfiguracaoEmArquivo'
export {
  type ArgumentosBuscarArquivos,
  FerramentaBuscarArquivos,
  type OpcoesFerramentaBuscarArquivos,
} from '@/infra/ferramentas/busca/FerramentaBuscarArquivos'
export {
  type ArgumentosBuscarTexto,
  FerramentaBuscarTexto,
  type OpcoesFerramentaBuscarTexto,
} from '@/infra/ferramentas/busca/FerramentaBuscarTexto'
export { compilarGlob } from '@/infra/ferramentas/busca/padraoGlob'
export {
  type ArgumentosExecutarComando,
  FerramentaExecutarComando,
  type OpcoesFerramentaExecutarComando,
} from '@/infra/ferramentas/comando/FerramentaExecutarComando'
export {
  type ArgumentosEditarArquivo,
  FerramentaEditarArquivo,
  type OpcoesFerramentaEditarArquivo,
} from '@/infra/ferramentas/escrita/FerramentaEditarArquivo'
export {
  type ArgumentosEscreverArquivo,
  FerramentaEscreverArquivo,
  type OpcoesFerramentaEscreverArquivo,
} from '@/infra/ferramentas/escrita/FerramentaEscreverArquivo'
export {
  type ArgumentosLerArquivo,
  FerramentaLerArquivo,
  type OpcoesFerramentaLerArquivo,
} from '@/infra/ferramentas/leitura/FerramentaLerArquivo'
export {
  type ArgumentosListarArquivos,
  FerramentaListarArquivos,
  type OpcoesFerramentaListarArquivos,
} from '@/infra/ferramentas/leitura/FerramentaListarArquivos'
export { RastreadorDeArquivosLidos } from '@/infra/ferramentas/leitura/RastreadorDeArquivosLidos'
export { criarFiltroGitignore } from '@/infra/ferramentas/suporte/filtroGitignore'
export {
  TAMANHO_MAXIMO_DA_SAIDA,
  truncarSaidaDaFerramenta,
} from '@/infra/ferramentas/suporte/truncarSaidaDaFerramenta'
export { RepositorioDeEstadoEmMemoria } from '@/infra/provedores/estado/RepositorioDeEstadoEmMemoria'
export { AcumuladorDeFluxoSse } from '@/infra/provedores/openai/AcumuladorDeFluxoSse'
export {
  ClienteOpenAiCompativel,
  type OpcoesDoClienteOpenAi,
} from '@/infra/provedores/openai/ClienteOpenAiCompativel'
export { extrairResetDeCabecalhos } from '@/infra/provedores/openai/extrairResetDeCabecalhos'
export { resolverCaminhoSeguro } from '@/infra/sistema/arquivos/resolverCaminhoSeguro'
export { SistemaDeArquivosLocal } from '@/infra/sistema/arquivos/SistemaDeArquivosLocal'
export { ExecutorDeComandosLocal } from '@/infra/sistema/comandos/ExecutorDeComandosLocal'
export {
  BarramentoDeEventosEmMemoria,
  type OpcoesDoBarramentoDeEventos,
} from '@/infra/sistema/eventos/BarramentoDeEventosEmMemoria'
export {
  lerUltimoLog,
  localizarUltimoLog,
  obterDiretorioPadraoDeLogs,
  type ResultadoDeLeituraDeLog,
} from '@/infra/sistema/logs/localizarUltimoLog'
export {
  type OpcoesDoRegistradorDeLogs,
  RegistradorDeLogsEmArquivo,
} from '@/infra/sistema/logs/RegistradorDeLogsEmArquivo'
export { RegistradorDeUsoSqlite } from '@/infra/uso/RegistradorDeUsoSqlite'
export type { Ferramenta } from '@/portas/agente/Ferramenta'
export type { RepositorioDeSessao } from '@/portas/agente/RepositorioDeSessao'
export type { SolicitadorDeAprovacao } from '@/portas/agente/SolicitadorDeAprovacao'
export type {
  BarramentoDeEventos,
  OuvinteDeEvento,
} from '@/portas/observabilidade/BarramentoDeEventos'
export type { RegistradorDeLogs } from '@/portas/observabilidade/RegistradorDeLogs'
export type { ClienteDeProvedor } from '@/portas/provedores/ClienteDeProvedor'
export type { FonteDeConfiguracao } from '@/portas/provedores/FonteDeConfiguracao'
export type { RegistradorDeUso } from '@/portas/provedores/RegistradorDeUso'
export type { RepositorioDeEstadoDosProvedores } from '@/portas/provedores/RepositorioDeEstadoDosProvedores'
export type { ResolvedorDeChaves } from '@/portas/provedores/ResolvedorDeChaves'
export type { ExecutorDeComandos } from '@/portas/sistema/ExecutorDeComandos'
export type { Relogio } from '@/portas/sistema/Relogio'
export type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

export const VERSAO_DO_HIVECODE = '0.1.0'
