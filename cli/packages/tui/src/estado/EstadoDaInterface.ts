import {
  adicionarItemNaInterface,
  aplicarEventoNaInterface,
  encerrarGrupoDeFerramentas,
  limparAtividadeAtual,
} from '@tui/estado/aplicarEventoNaInterface'
import { formatarResumoDoGrupo } from '@tui/estado/reduzirAtividade'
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

function alternarExpandidoDoUltimoGrupo(estado: EstadoDaInterface): EstadoDaInterface {
  let indiceAlvo = -1
  for (let i = estado.itens.length - 1; i >= 0; i--) {
    if (estado.itens[i]?.tipo === 'grupo_ferramentas') {
      indiceAlvo = i
      break
    }
  }
  if (indiceAlvo === -1) {
    return estado
  }
  return {
    ...estado,
    itens: estado.itens.map((item, idx) => {
      if (idx !== indiceAlvo || !item.grupo) {
        return item
      }
      const grupo = { ...item.grupo, expandido: !item.grupo.expandido }
      return { ...item, grupo, texto: formatarResumoDoGrupo(grupo) }
    }),
  }
}

function alternarExpandidoDeTodosGrupos(estado: EstadoDaInterface): EstadoDaInterface {
  const algumRecolhido = estado.itens.some(
    (item) => item.tipo === 'grupo_ferramentas' && item.grupo && !item.grupo.expandido,
  )
  return {
    ...estado,
    itens: estado.itens.map((item) => {
      if (item.tipo !== 'grupo_ferramentas' || !item.grupo) {
        return item
      }
      const grupo = { ...item.grupo, expandido: algumRecolhido }
      return { ...item, grupo, texto: formatarResumoDoGrupo(grupo) }
    }),
  }
}

function finalizarStreaming(estado: EstadoDaInterface, textoFinal?: string): EstadoDaInterface {
  const comGrupo = encerrarGrupoDeFerramentas(estado)
  const conteudo = (textoFinal ?? comGrupo.textoEmStreaming).trim()
  const { turnoIniciadoEmMs: _t, ...semTurno } = comGrupo
  const base = limparAtividadeAtual({
    ...semTurno,
    textoEmStreaming: '',
    ocupado: false,
    tokensNoTurno: 0,
    passoAtual: 0,
  })
  if (conteudo.length === 0) {
    return base
  }
  return adicionarItemNaInterface(base, 'assistente', conteudo)
}

export function criarEstadoInicialDaInterface(
  opcoes: OpcoesIniciaisDaInterface,
): EstadoDaInterface {
  const itens = opcoes.itensIniciais ? [...opcoes.itensIniciais] : []
  return {
    itens,
    alteracoesDeArquivos: [],
    modoDeDiff: 'unificado',
    modoDeFerramentas: opcoes.modoDeFerramentasInicial ?? 'resumido',
    textoEmStreaming: '',
    ocupado: false,
    provedorAtivo: opcoes.provedorInicial,
    modeloAtivo: opcoes.modeloInicial,
    tituloDaSessao: opcoes.tituloInicialDaSessao,
    nomeDoTema: opcoes.nomeDoTemaInicial,
    proximoId: itens.length + 1,
    tokensNoTurno: 0,
    passoAtual: 0,
  }
}

function limparSaidaArmada(estado: EstadoDaInterface): EstadoDaInterface {
  const { saidaArmadaAte: _s, ...resto } = estado
  return resto
}

function limparConversaDaInterface(estado: EstadoDaInterface): EstadoDaInterface {
  const { grupoEmAndamento: _g, saidaArmadaAte: _s, ...semGrupo } = estado
  return limparAtividadeAtual({
    ...semGrupo,
    itens: [],
    alteracoesDeArquivos: [],
    textoEmStreaming: '',
    ocupado: false,
  })
}

function reduzirAcaoDeExibicao(
  estado: EstadoDaInterface,
  acao: AcaoDaInterface,
): EstadoDaInterface | undefined {
  switch (acao.tipo) {
    case 'DefinirTema':
      return { ...estado, nomeDoTema: acao.tema }
    case 'AlternarTema':
      return { ...estado, nomeDoTema: alternarNomeDoTema(estado.nomeDoTema) }
    case 'AlternarModoDeDiff':
      return {
        ...estado,
        modoDeDiff: estado.modoDeDiff === 'unificado' ? 'lado_a_lado' : 'unificado',
      }
    case 'AlternarDetalhesUltimoGrupo':
      return alternarExpandidoDoUltimoGrupo(estado)
    case 'AlternarDetalhesTodosGrupos':
      return alternarExpandidoDeTodosGrupos(estado)
    case 'ArmarSaida':
      return {
        ...estado,
        saidaArmadaAte: acao.ateEmMs,
        avisoDeStatus: { texto: acao.aviso, expiraEmMs: acao.ateEmMs },
      }
    case 'LimparArmacaoDeSaida':
      return limparSaidaArmada(estado)
    case 'MostrarAvisoDeStatus':
      return { ...estado, avisoDeStatus: { texto: acao.texto, expiraEmMs: acao.expiraEmMs } }
    default:
      return undefined
  }
}

export function reduzirEstadoDaInterface(
  estado: EstadoDaInterface,
  acao: AcaoDaInterface,
): EstadoDaInterface {
  const exibicao = reduzirAcaoDeExibicao(estado, acao)
  if (exibicao) {
    return exibicao
  }
  switch (acao.tipo) {
    case 'EnviarEntradaDoUsuario':
      return {
        ...adicionarItemNaInterface(limparSaidaArmada(estado), 'usuario', acao.texto),
        ocupado: true,
        textoEmStreaming: '',
        turnoIniciadoEmMs: Date.now(),
        tokensNoTurno: 0,
        passoAtual: 1,
      }
    case 'AplicarEventoDoAgente':
      return aplicarEventoNaInterface(estado, acao.evento)
    case 'RegistrarRespostaDoAssistente':
      return finalizarStreaming(estado, acao.texto)
    case 'RegistrarMensagemDeSistema':
      return adicionarItemNaInterface(
        limparAtividadeAtual({ ...estado, ocupado: false }),
        'sistema',
        acao.texto,
      )
    case 'FinalizarTurno':
      return finalizarStreaming(estado)
    case 'LimparConversa':
      return limparConversaDaInterface(estado)
    case 'CarregarItens':
      return {
        ...limparConversaDaInterface(estado),
        itens: [...acao.itens],
        proximoId: acao.itens.length + 1,
      }
    case 'AtualizarContexto':
      return {
        ...estado,
        provedorAtivo: acao.provedorAtivo ?? estado.provedorAtivo,
        modeloAtivo: acao.modeloAtivo ?? estado.modeloAtivo,
        tituloDaSessao: acao.tituloDaSessao ?? estado.tituloDaSessao,
      }
    default:
      return estado
  }
}
