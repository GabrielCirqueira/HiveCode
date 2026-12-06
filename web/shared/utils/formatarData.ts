function converterParaData(data: string | Date): Date {
  return typeof data === 'string' ? new Date(data) : data
}

export function formatarData(data: string | Date): string {
  const instancia = converterParaData(data)
  if (Number.isNaN(instancia.getTime())) {
    return '—'
  }
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(instancia)
}

export function formatarDataHora(data: string | Date): string {
  const instancia = converterParaData(data)
  if (Number.isNaN(instancia.getTime())) {
    return '—'
  }
  const dia = formatarData(instancia)
  const hora = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(instancia)
  return `${dia} às ${hora}`
}

export function tempoRelativo(data: string | Date): string {
  const instancia = converterParaData(data)
  if (Number.isNaN(instancia.getTime())) {
    return '—'
  }
  const diferencaSegundos = Math.round((instancia.getTime() - Date.now()) / 1000)
  const absoluto = Math.abs(diferencaSegundos)
  const formatador = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })

  if (absoluto < 60) {
    return 'agora há pouco'
  }
  if (absoluto < 3600) {
    return formatador.format(Math.round(diferencaSegundos / 60), 'minute')
  }
  if (absoluto < 86400) {
    return formatador.format(Math.round(diferencaSegundos / 3600), 'hour')
  }
  return formatador.format(Math.round(diferencaSegundos / 86400), 'day')
}
