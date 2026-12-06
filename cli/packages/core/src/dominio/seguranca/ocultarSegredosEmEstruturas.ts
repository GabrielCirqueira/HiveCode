import type { ChamadaDeFerramenta } from '@/dominio/conversa/ChamadaDeFerramenta'
import type { Mensagem } from '@/dominio/conversa/Mensagem'
import type { EventoDoAgente } from '@/dominio/eventos/EventoDoAgente'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'

function ocultarValorDesconhecido(valor: unknown, segredos: readonly string[]): unknown {
  if (typeof valor === 'string') {
    return ocultarSegredos(valor, segredos)
  }
  if (Array.isArray(valor)) {
    return valor.map((item) => ocultarValorDesconhecido(item, segredos))
  }
  if (valor !== null && typeof valor === 'object') {
    return ocultarRegistro(valor as Record<string, unknown>, segredos)
  }
  return valor
}

function ocultarRegistro(
  registro: Readonly<Record<string, unknown>>,
  segredos: readonly string[],
): Readonly<Record<string, unknown>> {
  const sanitizado: Record<string, unknown> = {}
  for (const [chave, valor] of Object.entries(registro)) {
    sanitizado[chave] = ocultarValorDesconhecido(valor, segredos)
  }
  return sanitizado
}

function ocultarChamada(
  chamada: ChamadaDeFerramenta,
  segredos: readonly string[],
): ChamadaDeFerramenta {
  return {
    id: chamada.id,
    nome: chamada.nome,
    argumentos: ocultarRegistro(chamada.argumentos, segredos),
    ...(chamada.metadadosDoProvedor !== undefined
      ? { metadadosDoProvedor: chamada.metadadosDoProvedor }
      : {}),
  }
}

export function ocultarSegredosEmEvento(
  evento: EventoDoAgente,
  segredos: readonly string[],
): EventoDoAgente {
  switch (evento.tipo) {
    case 'TextoRecebido':
      return { tipo: 'TextoRecebido', trecho: ocultarSegredos(evento.trecho, segredos) }
    case 'RespostaReiniciada':
      return evento
    case 'ProvedorEmUso':
      return evento
    case 'FerramentaIniciada':
      return evento.alvo !== undefined
        ? { ...evento, alvo: ocultarSegredos(evento.alvo, segredos) }
        : evento
    case 'FerramentaConcluida':
      return {
        ...evento,
        ...(evento.alvo !== undefined ? { alvo: ocultarSegredos(evento.alvo, segredos) } : {}),
        ...(evento.motivo !== undefined
          ? { motivo: ocultarSegredos(evento.motivo, segredos) }
          : {}),
        ...(evento.saidaResumida !== undefined
          ? { saidaResumida: ocultarSegredos(evento.saidaResumida, segredos) }
          : {}),
      }
    case 'ProvedorTrocado':
      return evento
    case 'AprovacaoSolicitada':
      return {
        tipo: 'AprovacaoSolicitada',
        acao: evento.acao,
        detalhe: ocultarSegredos(evento.detalhe, segredos),
      }
    case 'ArquivoAlterado':
      return {
        tipo: 'ArquivoAlterado',
        caminho: evento.caminho,
        conteudoAnterior: ocultarSegredos(evento.conteudoAnterior, segredos),
        conteudoNovo: ocultarSegredos(evento.conteudoNovo, segredos),
        criado: evento.criado,
      }
    case 'ErroOcorrido':
      return { tipo: 'ErroOcorrido', mensagem: ocultarSegredos(evento.mensagem, segredos) }
  }
}

export function ocultarSegredosEmMensagem(
  mensagem: Mensagem,
  segredos: readonly string[],
): Mensagem {
  return {
    papel: mensagem.papel,
    conteudo: ocultarSegredos(mensagem.conteudo, segredos),
    ...(mensagem.chamadaId !== undefined ? { chamadaId: mensagem.chamadaId } : {}),
    ...(mensagem.provedorId !== undefined ? { provedorId: mensagem.provedorId } : {}),
    ...(mensagem.chamadasDeFerramenta !== undefined
      ? {
          chamadasDeFerramenta: mensagem.chamadasDeFerramenta.map((chamada) =>
            ocultarChamada(chamada, segredos),
          ),
        }
      : {}),
  }
}
