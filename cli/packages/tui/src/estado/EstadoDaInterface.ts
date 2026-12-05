import {
  adicionarItemNaInterface,
  aplicarEventoNaInterface,
  removerFerramentaAtual,
} from '@tui/estado/aplicarEventoNaInterface'
import type {
  AcaoDaInterface,
  EstadoDaInterface,
  ItemDeConversa,
  OpcoesIniciaisDaInterface,
  TipoDeItemDeConversa,
} from '@tui/estado/TiposDaInterface'
import { alternarNomeDoTema } from '@tui/temas/obterTema'

export type {
  AcaoDaInterface,
  EstadoDaInterface,
  ItemDeConversa,
  OpcoesIniciaisDaInterface,
  TipoDeItemDeConversa,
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
  return adicionarItemNaInterface(base, 'assistente', conteudo)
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
        ...adicionarItemNaInterface(estado, 'usuario', acao.texto),
        ocupado: true,
        textoEmStreaming: '',
      }
    case 'AplicarEventoDoAgente':
      return aplicarEventoNaInterface(estado, acao.evento)
    case 'RegistrarRespostaDoAssistente':
      return finalizarStreaming(estado, acao.texto)
    case 'RegistrarMensagemDeSistema':
      return adicionarItemNaInterface(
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
