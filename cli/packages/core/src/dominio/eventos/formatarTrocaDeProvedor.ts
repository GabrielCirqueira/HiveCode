import type { EventoDoAgente, MotivoDeTrocaDeProvedor } from '@/dominio/eventos/EventoDoAgente'

const LIMITE_SEGUNDOS_EM_MINUTOS = 60
const LIMITE_SEGUNDOS_EM_HORARIO = 1_800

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

export function formatarRetornoDeProvedor(
  voltaEmSegundos: number,
  agoraEmMs: number = Date.now(),
): string {
  if (voltaEmSegundos < LIMITE_SEGUNDOS_EM_MINUTOS) {
    return `volta em ${voltaEmSegundos}s`
  }
  if (voltaEmSegundos < LIMITE_SEGUNDOS_EM_HORARIO) {
    const minutos = Math.max(1, Math.round(voltaEmSegundos / 60))
    return `volta em ${minutos}min`
  }
  const alvo = new Date(agoraEmMs + voltaEmSegundos * 1_000)
  const horas = String(alvo.getHours()).padStart(2, '0')
  const minutos = String(alvo.getMinutes()).padStart(2, '0')
  return `volta às ${horas}:${minutos}`
}

export function descreverMotivoDeTroca(
  motivo: MotivoDeTrocaDeProvedor,
  voltaEmSegundos?: number,
  agoraEmMs?: number,
): string {
  const base = ROTULOS_DE_MOTIVO[motivo]
  if (voltaEmSegundos !== undefined && voltaEmSegundos > 0) {
    return `${base}, ${formatarRetornoDeProvedor(voltaEmSegundos, agoraEmMs)}`
  }
  return base
}

export function formatarMensagemDeTrocaDeProvedor(
  evento: Extract<EventoDoAgente, { readonly tipo: 'ProvedorTrocado' }>,
  agoraEmMs?: number,
): string {
  const detalhe = descreverMotivoDeTroca(evento.motivo, evento.voltaEmSegundos, agoraEmMs)
  return `${evento.de} → ${evento.para} (${evento.modeloPara}) · ${detalhe}`
}
