export { expandirArquivos } from '@/aplicacao/agente/expandirArquivos'
export { HistoricoDeAlteracoes } from '@/aplicacao/agente/HistoricoDeAlteracoes'
export {
  type DependenciasDoLoop,
  LIMITE_DE_PASSOS,
  LoopDoAgente,
  type ResultadoDoLoop,
} from '@/aplicacao/agente/LoopDoAgente'
export { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
export { SessaoAtiva } from '@/aplicacao/agente/SessaoAtiva'
export {
  criarRegistroPadraoDeComandosDeBarra,
  RegistroDeComandosDeBarra,
} from '@/aplicacao/comandos/RegistroDeComandosDeBarra'
export {
  type OpcoesDeVinculacao,
  type ResumoDeStatusDaConta,
  ServicoDeContaDoCli,
} from '@/aplicacao/conta/ServicoDeContaDoCli'
export {
  avaliarPrazoOffline,
  DIAS_MAXIMO_OFFLINE_PADRAO,
  type ResultadoDePrazoOffline,
  type ResultadoDeRevogacaoLocal,
  tratarRevogacaoDoDispositivo,
} from '@/aplicacao/conta/tratarRevogacao'
export {
  CompactadorDeHistorico,
  type EtapaDeCompactacao,
  type ResultadoDaCompactacao,
} from '@/aplicacao/contexto/CompactadorDeHistorico'
export { estimarTokensDoHistorico } from '@/aplicacao/contexto/estimarTokensDoHistorico'
export {
  carregarPromptDeSistema,
  montarPromptDeSistema,
} from '@/aplicacao/contexto/montarPromptDeSistema'
export { AvaliadorDePermissao } from '@/aplicacao/permissoes/AvaliadorDePermissao'
export { escolherProvedorInicial } from '@/aplicacao/pool/ordenarEntradasParaPedido'
export {
  type DependenciasDoPool,
  type EntradaDeProvedorNoPool,
  LIMITE_MAXIMO_DE_TENTATIVAS,
  PoolDeProvedores,
} from '@/aplicacao/pool/PoolDeProvedores'
export {
  type DependenciasDoEnvioDeRelatorio,
  enviarRelatorioDeSessao,
  type PedidoDeRelatorio,
  type ResultadoDoRelatorio,
} from '@/aplicacao/relatorio/EnviarRelatorioDeSessao'
export { OuvinteDeRegistro } from '@/aplicacao/sessao/OuvinteDeRegistro'
export {
  type ResultadoDaSincronizacao,
  SincronizadorDeConfiguracao,
} from '@/aplicacao/sincronizacao/SincronizadorDeConfiguracao'
export {
  type CredencialDeEnvio,
  type DependenciasDoSincronizador,
  SincronizadorDeSessao,
} from '@/aplicacao/sincronizacao/SincronizadorDeSessao'
export {
  type OpcoesDoVerificadorDeProjeto,
  type ResultadoDaVerificacao,
  VerificadorDeProjeto,
} from '@/aplicacao/verificacao/VerificadorDeProjeto'
export type {
  AcaoDeComandoDeBarra,
  ComandoDeBarra,
  ContextoDeComandoDeBarra,
  ResumoDeComandoDeBarra,
} from '@/dominio/comandos/ComandoDeBarra'
export {
  CONFIGURACAO_DE_USUARIO_PADRAO,
  type ConfiguracaoDeUsuario,
  type ModoDeAnimacoes,
  type ModoDeFerramentas,
} from '@/dominio/configuracao/ConfiguracaoDeUsuario'
export {
  type PreferenciasSincronizadas,
  resolverPreferencias,
} from '@/dominio/configuracao/PreferenciasDoCli'
export {
  type ConfiguracaoSincronizadaLocal,
  derivarVariavelDeChaveWeb,
  extrairMapaDeChavesSincronizadas,
  mesclarProvedoresComSincronizacao,
  type OrigemDoProvedor,
} from '@/dominio/conta/ConfiguracaoSincronizada'
export {
  type CredencialDeDispositivo,
  normalizarTokenDeVinculacao,
  type PedidoDePareamento,
  type PerfilDeServidor,
  type ProvedorSincronizadoDaWeb,
  type RespostaDeDispositivoAtual,
  type RespostaDeSaudeWeb,
  type ResultadoDeConfiguracaoWeb,
  type ResultadoDePareamento,
  resolverUrlPadraoDoPerfil,
  validarFormatoTokenDeVinculacao,
  validarUrlDeServidor,
  validarUrlParaPerfil,
} from '@/dominio/conta/CredencialDeDispositivo'
export type { ChamadaDeFerramenta } from '@/dominio/conversa/ChamadaDeFerramenta'
export type {
  DefinicaoDeFerramenta,
  PedidoDeConversa,
  RespostaDeConversa,
  UsoDeTokens,
} from '@/dominio/conversa/Conversa'
export {
  exportarSessaoParaMarkdown,
  resolverSessaoPorPrefixo,
} from '@/dominio/conversa/formatarSessaoEmMarkdown'
export { gerarTituloDeSessao } from '@/dominio/conversa/gerarTituloDeSessao'
export type { Mensagem, PapelDaMensagem } from '@/dominio/conversa/Mensagem'
export type { ResumoDeSessao, Sessao } from '@/dominio/conversa/Sessao'
export { ArquivoForaDoProjeto } from '@/dominio/erros/ArquivoForaDoProjeto'
export { ChaveDeProvedorInvalida } from '@/dominio/erros/ChaveDeProvedorInvalida'
export { ConfiguracaoInvalida } from '@/dominio/erros/ConfiguracaoInvalida'
export { ErroDeComunicacaoComProvedor } from '@/dominio/erros/ErroDeComunicacaoComProvedor'
export { type CodigoDeErroDoServidor, ErroDeServidorWeb } from '@/dominio/erros/ErroDeServidorWeb'
export { ErroDoHivecode } from '@/dominio/erros/ErroDoHivecode'
export { LimiteDePassosExcedido } from '@/dominio/erros/LimiteDePassosExcedido'
export { LimiteDoProvedorAtingido } from '@/dominio/erros/LimiteDoProvedorAtingido'
export {
  type FalhaDeTentativaDeProvedor,
  NenhumProvedorDisponivel,
} from '@/dominio/erros/NenhumProvedorDisponivel'
export { RequisicaoCancelada } from '@/dominio/erros/RequisicaoCancelada'
export type { EventoDoAgente, MotivoDeTrocaDeProvedor } from '@/dominio/eventos/EventoDoAgente'
export {
  descreverMotivoDeTroca,
  formatarMensagemDeTrocaDeProvedor,
} from '@/dominio/eventos/formatarTrocaDeProvedor'
export type { EntradaDeLog, NivelDeLog } from '@/dominio/eventos/Log'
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
  ConfiguracaoDeAmbienteDeProjeto,
  ConfiguracaoDeProjeto,
  ConfiguracaoDeVerificacao,
  MomentoDeVerificacao,
} from '@/dominio/projeto/ConfiguracaoDeProjeto'
export {
  aplicarCapacidadesNaConfiguracao,
  type CapacidadeDeProvedor,
  type MapaDeCapacidades,
} from '@/dominio/provedores/CapacidadeDeProvedor'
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
export {
  construirAmbienteSeguro,
  type OpcoesDeAmbienteSeguro,
} from '@/dominio/seguranca/construirAmbienteSeguro'
export { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
export type {
  AcaoDePermissao,
  ConsultaDePermissao,
  DecisaoDeAprovacao,
  PedidoDeAprovacao,
  RegraDePermissao,
  ResultadoDePermissao,
  TipoDeAlvoDePermissao,
} from '@/dominio/seguranca/Permissao'
export {
  formatarResumoDaRedacao,
  redigirRegistro,
  redigirTexto,
} from '@/dominio/seguranca/redigirRegistro'
export { mapearEventoParaRegistro } from '@/dominio/sessao/mapearEventoParaRegistro'
export {
  type AmbienteDaSessao,
  type ContextoDoRegistro,
  criarRegistroDeSessao,
  EVENTOS_SEM_REGISTRO_DE_SESSAO,
  type RegistroDeSessao,
  TIPOS_DE_REGISTRO_DE_SESSAO,
  VERSAO_DO_FORMATO_DE_SESSAO,
} from '@/dominio/sessao/RegistroDeSessao'
export { truncarRegistro } from '@/dominio/sessao/truncarRegistro'
export {
  type EstadoDaSincronizacaoWeb,
  rotuloDaSincronizacaoWeb,
} from '@/dominio/sincronizacao/EstadoDaSincronizacaoWeb'
export { LeitorDeChavesDeAmbiente } from '@/infra/configuracao/ambiente/LeitorDeChavesDeAmbiente'
export {
  carregarCapacidadesDeArquivo,
  obterCaminhoPadraoDeCapacidades,
  salvarCapacidadesEmArquivo,
} from '@/infra/configuracao/arquivo/capacidadesEmArquivo'
export {
  carregarConfiguracaoDeProjeto,
  validarConfiguracaoDeProjeto,
} from '@/infra/configuracao/arquivo/configuracaoDeProjetoEmArquivo'
export {
  carregarConfiguracaoDeUsuario,
  obterCaminhoPadraoDeConfiguracaoDeUsuario,
  salvarConfiguracaoDeUsuario,
} from '@/infra/configuracao/arquivo/configuracaoDeUsuarioEmArquivo'
export { validarConfiguracao } from '@/infra/configuracao/arquivo/EsquemaDaConfiguracao'
export { FonteDeConfiguracaoEmArquivo } from '@/infra/configuracao/arquivo/FonteDeConfiguracaoEmArquivo'
export {
  ArmazemDeChavesSincronizadasEmArquivo,
  obterCaminhoDeChavesSincronizadas,
} from '@/infra/conta/ArmazemDeChavesSincronizadasEmArquivo'
export {
  ArmazemDeCredenciaisEmArquivo,
  obterCaminhoDeCredenciais,
} from '@/infra/conta/ArmazemDeCredenciaisEmArquivo'
export { FerramentaBuscarArquivos } from '@/infra/ferramentas/busca/FerramentaBuscarArquivos'
export { FerramentaBuscarTexto } from '@/infra/ferramentas/busca/FerramentaBuscarTexto'
export { FerramentaExecutarComando } from '@/infra/ferramentas/comando/FerramentaExecutarComando'
export { FerramentaEditarArquivo } from '@/infra/ferramentas/escrita/FerramentaEditarArquivo'
export { FerramentaEscreverArquivo } from '@/infra/ferramentas/escrita/FerramentaEscreverArquivo'
export { FerramentaLerArquivo } from '@/infra/ferramentas/leitura/FerramentaLerArquivo'
export { FerramentaListarArquivos } from '@/infra/ferramentas/leitura/FerramentaListarArquivos'
export { RastreadorDeArquivosLidos } from '@/infra/ferramentas/leitura/RastreadorDeArquivosLidos'
export { RepositorioDeEstadoEmMemoria } from '@/infra/provedores/estado/RepositorioDeEstadoEmMemoria'
export { ClienteOpenAiCompativel } from '@/infra/provedores/openai/ClienteOpenAiCompativel'
export { FilaDeRelatoriosPendentes } from '@/infra/relatorio/FilaDeRelatoriosPendentes'
export {
  ClienteDoServidorHttp,
  type OpcoesDoClienteDoServidorHttp,
} from '@/infra/servidor/ClienteDoServidorHttp'
export {
  type ResultadoDaValidacaoDoRegistro,
  validarRegistroDeSessao,
} from '@/infra/sessoes/esquemaDoRegistroDeSessao'
export {
  obterDiretorioPadraoDeJournals,
  RepositorioDeJournalEmArquivo,
} from '@/infra/sessoes/RepositorioDeJournalEmArquivo'
export {
  obterCaminhoPadraoDoBancoDeSessoes,
  RepositorioDeSessaoSqlite,
} from '@/infra/sessoes/RepositorioDeSessaoSqlite'
export { ClienteDeIngestaoHttp } from '@/infra/sincronizacao/ClienteDeIngestaoHttp'
export { RepositorioDeOffsetEmArquivo } from '@/infra/sincronizacao/RepositorioDeOffsetEmArquivo'
export { SistemaDeArquivosLocal } from '@/infra/sistema/arquivos/SistemaDeArquivosLocal'
export { ExecutorDeComandosLocal } from '@/infra/sistema/comandos/ExecutorDeComandosLocal'
export { BarramentoDeEventosEmMemoria } from '@/infra/sistema/eventos/BarramentoDeEventosEmMemoria'
export {
  lerUltimoLog,
  localizarUltimoLog,
  obterDiretorioPadraoDeLogs,
} from '@/infra/sistema/logs/localizarUltimoLog'
export { RegistradorDeLogsEmArquivo } from '@/infra/sistema/logs/RegistradorDeLogsEmArquivo'
export { RelogioDoSistema } from '@/infra/sistema/relogio/RelogioDoSistema'
export { RegistradorDeUsoSqlite } from '@/infra/uso/RegistradorDeUsoSqlite'
export type { Ferramenta } from '@/portas/agente/Ferramenta'
export type { RepositorioDeSessao } from '@/portas/agente/RepositorioDeSessao'
export type { SolicitadorDeAprovacao } from '@/portas/agente/SolicitadorDeAprovacao'
export type { ArmazemDeChavesSincronizadas } from '@/portas/conta/ArmazemDeChavesSincronizadas'
export type { ArmazemDeCredenciais } from '@/portas/conta/ArmazemDeCredenciais'
export type { ClienteDoServidorWeb } from '@/portas/conta/ClienteDoServidorWeb'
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
export type {
  RepositorioDeJournal,
  ResultadoDoAcrescimo,
  ResumoDeJournal,
} from '@/portas/sessao/RepositorioDeJournal'
export type { ExecutorDeComandos } from '@/portas/sistema/ExecutorDeComandos'
export type { Relogio } from '@/portas/sistema/Relogio'
export type { SistemaDeArquivos } from '@/portas/sistema/SistemaDeArquivos'

export const VERSAO_DO_HIVECODE = '0.3.0'
