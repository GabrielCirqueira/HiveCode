import type { EventoDoAgente, MotivoDeTrocaDeProvedor } from '@/dominio/eventos/EventoDoAgente'

const ROTULOS_DE_MOTIVO: Readonly<Record<MotivoDeTrocaDeProvedor, string>> = {
  limite: 'limite atingido',
  chave_invalida: 'chave inválida',
  erro_temporario: 'falha temporária',
  erro_do_provedor: 'erro do provedor',
  modelo_inexistente: 'modelo não encontrado',
  tokens_excedidos: 'contexto excedido',
  sem_suporte_a_ferramentas: 'sem suporte a ferramentas',
  preferencia_do_usuario: 'escolha do usuário',
}

export function descreverMotivoDeTroca(
  motivo: MotivoDeTrocaDeProvedor,
  voltaEmSegundos?: number,
): string {
  const base = ROTULOS_DE_MOTIVO[motivo]
  if (voltaEmSegundos !== undefined && voltaEmSegundos > 0) {
    return `${base}, volta em ${voltaEmSegundos}s`
  }
  return base
}

export function formatarMensagemDeTrocaDeProvedor(
  evento: Extract<EventoDoAgente, { readonly tipo: 'ProvedorTrocado' }>,
): string {
  const detalhe = descreverMotivoDeTroca(evento.motivo, evento.voltaEmSegundos)
  return `${evento.de} → ${evento.para} (${evento.modeloPara}) · ${detalhe}`
}
