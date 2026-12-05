import type { EventoDoAgente } from '@/dominio/eventos/EventoDoAgente'

export type ConsumidorDeEventos<Retorno = void> = {
  readonly TextoRecebido: (
    evento: Extract<EventoDoAgente, { readonly tipo: 'TextoRecebido' }>,
  ) => Retorno
  readonly RespostaReiniciada: (
    evento: Extract<EventoDoAgente, { readonly tipo: 'RespostaReiniciada' }>,
  ) => Retorno
  readonly ProvedorEmUso: (
    evento: Extract<EventoDoAgente, { readonly tipo: 'ProvedorEmUso' }>,
  ) => Retorno
  readonly FerramentaIniciada: (
    evento: Extract<EventoDoAgente, { readonly tipo: 'FerramentaIniciada' }>,
  ) => Retorno
  readonly FerramentaConcluida: (
    evento: Extract<EventoDoAgente, { readonly tipo: 'FerramentaConcluida' }>,
  ) => Retorno
  readonly ProvedorTrocado: (
    evento: Extract<EventoDoAgente, { readonly tipo: 'ProvedorTrocado' }>,
  ) => Retorno
  readonly AprovacaoSolicitada: (
    evento: Extract<EventoDoAgente, { readonly tipo: 'AprovacaoSolicitada' }>,
  ) => Retorno
  readonly ArquivoAlterado: (
    evento: Extract<EventoDoAgente, { readonly tipo: 'ArquivoAlterado' }>,
  ) => Retorno
  readonly ErroOcorrido: (
    evento: Extract<EventoDoAgente, { readonly tipo: 'ErroOcorrido' }>,
  ) => Retorno
}

function assegurarExaustividade(eventoInesperado: never): never {
  throw new Error(`Evento do agente não tratado: ${JSON.stringify(eventoInesperado)}`)
}

export function tratarEventoDoAgente<Retorno>(
  evento: EventoDoAgente,
  consumidor: ConsumidorDeEventos<Retorno>,
): Retorno {
  switch (evento.tipo) {
    case 'TextoRecebido':
      return consumidor.TextoRecebido(evento)
    case 'RespostaReiniciada':
      return consumidor.RespostaReiniciada(evento)
    case 'ProvedorEmUso':
      return consumidor.ProvedorEmUso(evento)
    case 'FerramentaIniciada':
      return consumidor.FerramentaIniciada(evento)
    case 'FerramentaConcluida':
      return consumidor.FerramentaConcluida(evento)
    case 'ProvedorTrocado':
      return consumidor.ProvedorTrocado(evento)
    case 'AprovacaoSolicitada':
      return consumidor.AprovacaoSolicitada(evento)
    case 'ArquivoAlterado':
      return consumidor.ArquivoAlterado(evento)
    case 'ErroOcorrido':
      return consumidor.ErroOcorrido(evento)
    default:
      return assegurarExaustividade(evento)
  }
}
