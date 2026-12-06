import type { EventoDoAgente } from '@/dominio/eventos/EventoDoAgente'
import { tratarEventoDoAgente } from '@/dominio/eventos/tratarEventoDoAgente'
import {
  type ContextoDoRegistro,
  criarRegistroDeSessao,
  type RegistroDeSessao,
} from '@/dominio/sessao/RegistroDeSessao'

function diffDoArquivo(anterior: string, novo: string): string {
  return `--- anterior\n+++ novo\n${anterior}\n---\n${novo}`
}

function resultadoDaFerramenta(
  evento: Extract<EventoDoAgente, { readonly tipo: 'FerramentaConcluida' }>,
): string {
  if (evento.saidaResumida) {
    return evento.saidaResumida
  }
  if (evento.motivo) {
    return evento.motivo
  }
  return evento.sucesso ? 'ok' : 'falhou'
}

export function mapearEventoParaRegistro(
  evento: EventoDoAgente,
  contexto: ContextoDoRegistro,
): RegistroDeSessao | undefined {
  return tratarEventoDoAgente<RegistroDeSessao | undefined>(evento, {
    TextoRecebido: () => undefined,
    ProvedorEmUso: () => undefined,
    RespostaReiniciada: () => criarRegistroDeSessao(contexto, 'resposta_reiniciada', {}),
    FerramentaIniciada: (atual) =>
      criarRegistroDeSessao(contexto, 'ferramenta_iniciada', {
        nome: atual.nome,
        argumentos: {
          ...(atual.alvo !== undefined ? { alvo: atual.alvo } : {}),
          ...(atual.tokensDaChamada !== undefined
            ? { tokensDaChamada: atual.tokensDaChamada }
            : {}),
        },
      }),
    FerramentaConcluida: (atual) =>
      criarRegistroDeSessao(contexto, 'ferramenta_concluida', {
        nome: atual.nome,
        sucesso: atual.sucesso,
        resultado: resultadoDaFerramenta(atual),
      }),
    ProvedorTrocado: (atual) =>
      criarRegistroDeSessao(contexto, 'provedor_trocado', {
        de: atual.de,
        para: atual.para,
        motivo: atual.motivo,
        ...(atual.voltaEmSegundos !== undefined ? { voltaEmSegundos: atual.voltaEmSegundos } : {}),
      }),
    AprovacaoSolicitada: (atual) =>
      criarRegistroDeSessao(contexto, 'aprovacao', {
        pedido: `${atual.acao}: ${atual.detalhe}`,
        decisao: 'pendente',
      }),
    ArquivoAlterado: (atual) =>
      criarRegistroDeSessao(contexto, 'arquivo_alterado', {
        caminho: atual.caminho,
        diff: diffDoArquivo(atual.conteudoAnterior, atual.conteudoNovo),
      }),
    ErroOcorrido: (atual) =>
      criarRegistroDeSessao(contexto, 'erro_ocorrido', { mensagem: atual.mensagem }),
  })
}
