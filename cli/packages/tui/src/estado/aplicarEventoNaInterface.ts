import {
  type EventoDoAgente,
  formatarMensagemDeTrocaDeProvedor,
  tratarEventoDoAgente,
} from '@hivecode/core'
import {
  type AlteracaoVisualDeArquivo,
  gerarAlteracaoVisualDeArquivo,
} from '@tui/diff/gerarDiffDeArquivo'
import type {
  EstadoDaInterface,
  ItemDeConversa,
  TipoDeItemDeConversa,
} from '@tui/estado/TiposDaInterface'

export function adicionarItemNaInterface(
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

export function removerFerramentaAtual(estado: EstadoDaInterface): EstadoDaInterface {
  const { ferramentaAtual: _descartada, ...restante } = estado
  return restante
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

export function aplicarEventoNaInterface(
  estado: EstadoDaInterface,
  evento: EventoDoAgente,
): EstadoDaInterface {
  return tratarEventoDoAgente(evento, {
    TextoRecebido: (e) => ({
      ...estado,
      textoEmStreaming: `${estado.textoEmStreaming}${e.trecho}`,
    }),
    RespostaReiniciada: () => ({
      ...estado,
      textoEmStreaming: '',
    }),
    ProvedorEmUso: (e) => ({
      ...estado,
      provedorAtivo: e.provedorId,
      modeloAtivo: e.modelo,
    }),
    FerramentaIniciada: (e) => ({
      ...adicionarItemNaInterface(estado, 'ferramenta', `Executando ${e.nome}...`, {
        titulo: e.nome,
      }),
      ferramentaAtual: e.nome,
    }),
    FerramentaConcluida: (e) =>
      removerFerramentaAtual(
        adicionarItemNaInterface(
          estado,
          'ferramenta',
          e.sucesso
            ? `${e.nome} concluída`
            : e.motivo
              ? `✗ ${e.nome}: ${e.motivo}`
              : `${e.nome} falhou`,
          { titulo: e.nome },
        ),
      ),
    ProvedorTrocado: (e) => ({
      ...adicionarItemNaInterface(estado, 'sistema', formatarMensagemDeTrocaDeProvedor(e)),
      provedorAtivo: e.para,
      modeloAtivo: e.modeloPara,
    }),
    AprovacaoSolicitada: (e) =>
      adicionarItemNaInterface(estado, 'sistema', `Aprovação solicitada (${e.acao}): ${e.detalhe}`),
    ArquivoAlterado: (e) => registrarArquivoAlterado(estado, e),
    ErroOcorrido: (e) =>
      removerFerramentaAtual(adicionarItemNaInterface(estado, 'erro', e.mensagem)),
  })
}
