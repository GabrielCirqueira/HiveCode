export type EstadoDaSincronizacaoWeb = 'em_dia' | 'enviando' | 'offline' | 'desligada'

export function rotuloDaSincronizacaoWeb(estado: EstadoDaSincronizacaoWeb): string {
  switch (estado) {
    case 'em_dia':
      return 'web ✓'
    case 'enviando':
      return 'web …'
    case 'offline':
      return 'web ✗'
    case 'desligada':
      return ''
  }
}
