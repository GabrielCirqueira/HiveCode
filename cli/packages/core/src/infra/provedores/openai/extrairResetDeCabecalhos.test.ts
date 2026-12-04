import { describe, expect, it } from 'bun:test'
import { extrairResetDeCabecalhos } from '@/infra/provedores/openai/extrairResetDeCabecalhos'

describe('extrairResetDeCabecalhos', () => {
  const agoraEmMs = Date.UTC(2026, 0, 1, 12, 0, 0)

  it('interpreta_retry_after_em_segundos_para_utc', () => {
    const cabecalhos = new Headers({ 'retry-after': '45' })

    expect(extrairResetDeCabecalhos(cabecalhos, agoraEmMs)).toBe('2026-01-01T12:00:45.000Z')
  })

  it('interpreta_duracoes_em_x_ratelimit_reset_e_escolhe_o_mais_distante', () => {
    const cabecalhos = new Headers({
      'x-ratelimit-reset-requests': '1m30s',
      'x-ratelimit-reset-tokens': '500ms',
    })

    expect(extrairResetDeCabecalhos(cabecalhos, agoraEmMs)).toBe('2026-01-01T12:01:30.000Z')
  })

  it('interpreta_timestamp_epoch_e_data_http', () => {
    const cabecalhosEpoch = new Headers({
      'x-ratelimit-reset': String(Math.floor(Date.UTC(2026, 0, 1, 12, 5, 0) / 1000)),
    })
    const cabecalhosData = new Headers({
      'retry-after': 'Thu, 01 Jan 2026 12:10:00 GMT',
    })

    expect(extrairResetDeCabecalhos(cabecalhosEpoch, agoraEmMs)).toBe('2026-01-01T12:05:00.000Z')
    expect(extrairResetDeCabecalhos(cabecalhosData, agoraEmMs)).toBe('2026-01-01T12:10:00.000Z')
  })

  it('retorna_undefined_quando_nao_ha_cabecalho_valido', () => {
    const cabecalhos = new Headers({ 'retry-after': 'invalido' })

    expect(extrairResetDeCabecalhos(cabecalhos, agoraEmMs)).toBeUndefined()
  })
})
