import {
  type EventoDoAgente,
  formatarMensagemDeTrocaDeProvedor,
  tratarEventoDoAgente,
} from '@hivecode/core'
import {
  type AlteracaoVisualDeArquivo,
  gerarAlteracaoVisualDeArquivo,
} from '@tui/diff/gerarDiffDeArquivo'
import { descreverFerramenta } from '@tui/estado/categoriasDeFerramentas'
import {
  formatarResumoDoGrupo,
  type GrupoDePasso,
  registrarConclusaoNoGrupo,
  registrarNotaNoGrupo,
} from '@tui/estado/reduzirAtividade'
import type {
  EstadoDaInterface,
  ItemDeConversa,
  TipoDeItemDeConversa,
} from '@tui/estado/TiposDaInterface'

const DURACAO_AVISO_TROCA_MS = 6_000

export function adicionarItemNaInterface(
  estado: EstadoDaInterface,
  tipo: TipoDeItemDeConversa,
  texto: string,
  extras: {
    readonly titulo?: string
    readonly compacto?: boolean
    readonly alteracao?: AlteracaoVisualDeArquivo
    readonly grupo?: GrupoDePasso
  } = {},
): EstadoDaInterface {
  const item: ItemDeConversa = {
    id: `item-${estado.proximoId}`,
    tipo,
    texto,
    ...(extras.titulo !== undefined ? { titulo: extras.titulo } : {}),
    ...(extras.compacto ? { compacto: true } : {}),
    ...(extras.alteracao !== undefined ? { alteracao: extras.alteracao } : {}),
    ...(extras.grupo !== undefined ? { grupo: extras.grupo } : {}),
  }
  return {
    ...estado,
    itens: [...estado.itens, item],
    proximoId: estado.proximoId + 1,
  }
}

export function limparAtividadeAtual(estado: EstadoDaInterface): EstadoDaInterface {
  const { ferramentaAtual: _f, atividade: _a, ...restante } = estado
  return restante
}

export function encerrarGrupoDeFerramentas(estado: EstadoDaInterface): EstadoDaInterface {
  const { grupoEmAndamento, ...semGrupo } = estado
  if (!grupoEmAndamento || grupoEmAndamento.itens.length === 0) {
    return semGrupo
  }
  return adicionarItemNaInterface(
    semGrupo,
    'grupo_ferramentas',
    formatarResumoDoGrupo(grupoEmAndamento),
    { grupo: grupoEmAndamento },
  )
}

function registrarArquivoAlterado(
  estado: EstadoDaInterface,
  evento: Extract<EventoDoAgente, { readonly tipo: 'ArquivoAlterado' }>,
): EstadoDaInterface {
  const alteracao = gerarAlteracaoVisualDeArquivo(evento)
  const comItem = adicionarItemNaInterface(estado, 'diff', alteracao.caminho, {
    titulo: alteracao.caminho,
    alteracao,
  })
  return {
    ...comItem,
    alteracoesDeArquivos: [...comItem.alteracoesDeArquivos, alteracao],
  }
}

function aplicarInicioDeFerramenta(
  estado: EstadoDaInterface,
  evento: Extract<EventoDoAgente, { readonly tipo: 'FerramentaIniciada' }>,
): EstadoDaInterface {
  const descritor = descreverFerramenta(evento.nome)
  const atividade = {
    rotulo: descritor.verbo,
    ...(evento.alvo !== undefined ? { alvo: evento.alvo } : {}),
    iniciadaEmMs: Date.now(),
  }
  const tokensSomados = estado.tokensNoTurno + (evento.tokensDaChamada ?? 0)
  if (estado.modoDeFerramentas === 'resumido') {
    return {
      ...estado,
      textoEmStreaming: '',
      ferramentaAtual: evento.nome,
      tokensNoTurno: tokensSomados,
      atividade,
    }
  }
  return {
    ...adicionarItemNaInterface(estado, 'ferramenta', `Executando ${evento.nome}...`, {
      titulo: evento.nome,
    }),
    ferramentaAtual: evento.nome,
    tokensNoTurno: tokensSomados,
    atividade,
  }
}

function formatarConclusaoCompleta(
  evento: Extract<EventoDoAgente, { readonly tipo: 'FerramentaConcluida' }>,
): string {
  if (evento.sucesso) {
    return `${evento.nome} concluída`
  }
  return evento.motivo ? `✗ ${evento.nome}: ${evento.motivo}` : `${evento.nome} falhou`
}

function aplicarConclusaoDeFerramenta(
  estado: EstadoDaInterface,
  evento: Extract<EventoDoAgente, { readonly tipo: 'FerramentaConcluida' }>,
): EstadoDaInterface {
  const duracaoMs = estado.atividade ? Math.max(0, Date.now() - estado.atividade.iniciadaEmMs) : 0
  const limpo = limparAtividadeAtual(estado)
  if (estado.modoDeFerramentas === 'completo') {
    return adicionarItemNaInterface(limpo, 'ferramenta', formatarConclusaoCompleta(evento), {
      titulo: evento.nome,
    })
  }
  const grupoAtualizado = registrarConclusaoNoGrupo(
    limpo.grupoEmAndamento,
    `grupo-${limpo.proximoId}`,
    {
      ferramenta: evento.nome,
      sucesso: evento.sucesso,
      duracaoMs,
      ...(evento.alvo !== undefined ? { alvo: evento.alvo } : {}),
      ...(evento.motivo !== undefined ? { motivo: evento.motivo } : {}),
      ...(evento.saidaResumida !== undefined ? { saidaResumida: evento.saidaResumida } : {}),
    },
  )
  const comGrupo: EstadoDaInterface = { ...limpo, grupoEmAndamento: grupoAtualizado }
  if (evento.sucesso) {
    return comGrupo
  }
  const textoFalha = evento.motivo
    ? `✗ ${evento.nome}: ${evento.motivo}`
    : `✗ ${evento.nome} falhou`
  return adicionarItemNaInterface(comGrupo, 'erro', textoFalha, { titulo: evento.nome })
}

export function aplicarEventoNaInterface(
  estado: EstadoDaInterface,
  evento: EventoDoAgente,
): EstadoDaInterface {
  return tratarEventoDoAgente(evento, {
    TextoRecebido: (e) => ({
      ...estado,
      textoEmStreaming: `${estado.textoEmStreaming}${e.trecho}`,
      tokensNoTurno: estado.tokensNoTurno + Math.ceil(e.trecho.length / 4),
    }),
    RespostaReiniciada: () => ({ ...estado, textoEmStreaming: '' }),
    ProvedorEmUso: (e) => ({
      ...estado,
      provedorAtivo: e.provedorId,
      modeloAtivo: e.modelo,
      passoAtual: estado.ocupado
        ? Math.max(1, estado.passoAtual + (estado.grupoEmAndamento ? 1 : 0))
        : estado.passoAtual,
    }),
    FerramentaIniciada: (e) => aplicarInicioDeFerramenta(estado, e),
    FerramentaConcluida: (e) => aplicarConclusaoDeFerramenta(estado, e),
    ProvedorTrocado: (e) => {
      const mensagem = formatarMensagemDeTrocaDeProvedor(e)
      const grupoAtualizado = registrarNotaNoGrupo(
        estado.grupoEmAndamento,
        `grupo-${estado.proximoId}`,
        `troca: ${mensagem}`,
      )
      return {
        ...adicionarItemNaInterface(estado, 'sistema', mensagem, { compacto: true }),
        provedorAtivo: e.para,
        modeloAtivo: e.modeloPara,
        grupoEmAndamento: grupoAtualizado,
        avisoDeStatus: { texto: mensagem, expiraEmMs: Date.now() + DURACAO_AVISO_TROCA_MS },
      }
    },
    AprovacaoSolicitada: (e) => ({
      ...estado,
      grupoEmAndamento: registrarNotaNoGrupo(
        estado.grupoEmAndamento,
        `grupo-${estado.proximoId}`,
        `aprovação (${e.acao}): ${e.detalhe}`,
      ),
      avisoDeStatus: {
        texto: `Aguardando aprovação (${e.acao})`,
        expiraEmMs: Date.now() + DURACAO_AVISO_TROCA_MS,
      },
    }),
    ArquivoAlterado: (e) => registrarArquivoAlterado(estado, e),
    ErroOcorrido: (e) => limparAtividadeAtual(adicionarItemNaInterface(estado, 'erro', e.mensagem)),
  })
}
