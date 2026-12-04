import { type EventoDoAgente, tratarEventoDoAgente } from '@hivecode/core'
import {
  type AlteracaoVisualDeArquivo,
  gerarAlteracaoVisualDeArquivo,
  type ModoDeDiff,
} from '@tui/diff/gerarDiffDeArquivo'
import { alternarNomeDoTema } from '@tui/temas/obterTema'
import type { NomeDoTema } from '@tui/temas/TemaDoHivecode'

export type TipoDeItemDeConversa =
  | 'usuario'
  | 'assistente'
  | 'sistema'
  | 'ferramenta'
  | 'diff'
  | 'erro'

export type ItemDeConversa = {
  readonly id: string
  readonly tipo: TipoDeItemDeConversa
  readonly texto: string
  readonly titulo?: string
  readonly alteracao?: AlteracaoVisualDeArquivo
}

export type EstadoDaInterface = {
  readonly itens: readonly ItemDeConversa[]
  readonly alteracoesDeArquivos: readonly AlteracaoVisualDeArquivo[]
  readonly modoDeDiff: ModoDeDiff
  readonly textoEmStreaming: string
  readonly ocupado: boolean
  readonly provedorAtivo: string
  readonly modeloAtivo: string
  readonly tituloDaSessao: string
  readonly nomeDoTema: NomeDoTema
  readonly proximoId: number
  readonly ferramentaAtual?: string
}

export type OpcoesIniciaisDaInterface = {
  readonly provedorInicial: string
  readonly modeloInicial: string
  readonly tituloInicialDaSessao: string
  readonly nomeDoTemaInicial: NomeDoTema
}

export type AcaoDaInterface =
  | { readonly tipo: 'EnviarEntradaDoUsuario'; readonly texto: string }
  | { readonly tipo: 'AplicarEventoDoAgente'; readonly evento: EventoDoAgente }
  | { readonly tipo: 'RegistrarRespostaDoAssistente'; readonly texto: string }
  | { readonly tipo: 'RegistrarMensagemDeSistema'; readonly texto: string }
  | { readonly tipo: 'FinalizarTurno' }
  | { readonly tipo: 'LimparConversa' }
  | {
      readonly tipo: 'AtualizarContexto'
      readonly provedorAtivo?: string
      readonly modeloAtivo?: string
      readonly tituloDaSessao?: string
    }
  | { readonly tipo: 'DefinirTema'; readonly tema: NomeDoTema }
  | { readonly tipo: 'AlternarTema' }
  | { readonly tipo: 'AlternarModoDeDiff' }

function adicionarItem(
  estado: EstadoDaInterface,
  tipo: TipoDeItemDeConversa,
  texto: string,
  extras: { readonly titulo?: string; readonly alteracao?: AlteracaoVisualDeArquivo } = {},
): EstadoDaInterface {
  const item: ItemDeConversa = {
    id: `item-${estado.proximoId}`,
    tipo,
    texto,
    ...(extras.titulo !== undefined ? { titulo: extras.titulo } : {}),
    ...(extras.alteracao !== undefined ? { alteracao: extras.alteracao } : {}),
  }
  return {
    ...estado,
    itens: [...estado.itens, item],
    proximoId: estado.proximoId + 1,
  }
}

function removerFerramentaAtual(estado: EstadoDaInterface): EstadoDaInterface {
  const { ferramentaAtual: _descartada, ...restante } = estado
  return restante
}

function registrarArquivoAlterado(
  estado: EstadoDaInterface,
  evento: Extract<EventoDoAgente, { readonly tipo: 'ArquivoAlterado' }>,
): EstadoDaInterface {
  const alteracao = gerarAlteracaoVisualDeArquivo(evento)
  const comItem = adicionarItem(estado, 'diff', alteracao.caminho, {
    titulo: alteracao.caminho,
    alteracao,
  })
  return {
    ...comItem,
    alteracoesDeArquivos: [...comItem.alteracoesDeArquivos, alteracao],
  }
}

function aplicarEvento(estado: EstadoDaInterface, evento: EventoDoAgente): EstadoDaInterface {
  return tratarEventoDoAgente(evento, {
    TextoRecebido: (e) => ({
      ...estado,
      textoEmStreaming: `${estado.textoEmStreaming}${e.trecho}`,
    }),
    FerramentaIniciada: (e) => ({
      ...adicionarItem(estado, 'ferramenta', `Executando ${e.nome}...`, { titulo: e.nome }),
      ferramentaAtual: e.nome,
    }),
    FerramentaConcluida: (e) =>
      removerFerramentaAtual(
        adicionarItem(estado, 'ferramenta', `${e.nome} ${e.sucesso ? 'concluída' : 'falhou'}`, {
          titulo: e.nome,
        }),
      ),
    ProvedorTrocado: (e) => ({
      ...adicionarItem(estado, 'sistema', `Provedor alternado: ${e.de} → ${e.para}`),
      provedorAtivo: e.para,
    }),
    AprovacaoSolicitada: (e) =>
      adicionarItem(estado, 'sistema', `Aprovação solicitada (${e.acao}): ${e.detalhe}`),
    ArquivoAlterado: (e) => registrarArquivoAlterado(estado, e),
    ErroOcorrido: (e) => removerFerramentaAtual(adicionarItem(estado, 'erro', e.mensagem)),
  })
}

function finalizarStreaming(estado: EstadoDaInterface, textoFinal?: string): EstadoDaInterface {
  const conteudo = (textoFinal ?? estado.textoEmStreaming).trim()
  const base = removerFerramentaAtual({
    ...estado,
    textoEmStreaming: '',
    ocupado: false,
  })
  if (conteudo.length === 0) {
    return base
  }
  return adicionarItem(base, 'assistente', conteudo)
}

export function criarEstadoInicialDaInterface(
  opcoes: OpcoesIniciaisDaInterface,
): EstadoDaInterface {
  return {
    itens: [],
    alteracoesDeArquivos: [],
    modoDeDiff: 'unificado',
    textoEmStreaming: '',
    ocupado: false,
    provedorAtivo: opcoes.provedorInicial,
    modeloAtivo: opcoes.modeloInicial,
    tituloDaSessao: opcoes.tituloInicialDaSessao,
    nomeDoTema: opcoes.nomeDoTemaInicial,
    proximoId: 1,
  }
}

export function reduzirEstadoDaInterface(
  estado: EstadoDaInterface,
  acao: AcaoDaInterface,
): EstadoDaInterface {
  switch (acao.tipo) {
    case 'EnviarEntradaDoUsuario':
      return {
        ...adicionarItem(estado, 'usuario', acao.texto),
        ocupado: true,
        textoEmStreaming: '',
      }
    case 'AplicarEventoDoAgente':
      return aplicarEvento(estado, acao.evento)
    case 'RegistrarRespostaDoAssistente':
      return finalizarStreaming(estado, acao.texto)
    case 'RegistrarMensagemDeSistema':
      return adicionarItem(
        removerFerramentaAtual({ ...estado, ocupado: false }),
        'sistema',
        acao.texto,
      )
    case 'FinalizarTurno':
      return finalizarStreaming(estado)
    case 'LimparConversa':
      return removerFerramentaAtual({
        ...estado,
        itens: [],
        alteracoesDeArquivos: [],
        textoEmStreaming: '',
        ocupado: false,
      })
    case 'AtualizarContexto':
      return {
        ...estado,
        provedorAtivo: acao.provedorAtivo ?? estado.provedorAtivo,
        modeloAtivo: acao.modeloAtivo ?? estado.modeloAtivo,
        tituloDaSessao: acao.tituloDaSessao ?? estado.tituloDaSessao,
      }
    case 'DefinirTema':
      return { ...estado, nomeDoTema: acao.tema }
    case 'AlternarTema':
      return { ...estado, nomeDoTema: alternarNomeDoTema(estado.nomeDoTema) }
    case 'AlternarModoDeDiff':
      return {
        ...estado,
        modoDeDiff: estado.modoDeDiff === 'unificado' ? 'lado_a_lado' : 'unificado',
      }
  }
}
