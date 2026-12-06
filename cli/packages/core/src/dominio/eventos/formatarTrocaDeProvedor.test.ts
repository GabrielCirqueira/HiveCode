import { describe, expect, it } from 'bun:test'
import {
  descreverMotivoDeTroca,
  formatarMensagemDeTrocaDeProvedor,
  formatarRetornoDeProvedor,
} from '@/dominio/eventos/formatarTrocaDeProvedor'

describe('formatarTrocaDeProvedor', () => {
  it('formata_segundos_minutos_e_horario_local_para_esperas_longas', () => {
    const base = new Date(2026, 11, 6, 15, 28, 0).getTime()
    expect(formatarRetornoDeProvedor(40, base)).toBe('volta em 40s')
    expect(formatarRetornoDeProvedor(300, base)).toBe('volta em 5min')
    expect(formatarRetornoDeProvedor(19_920, base)).toBe('volta às 21:00')

    expect(descreverMotivoDeTroca('limite', 19_920, base)).toBe('limite atingido, volta às 21:00')
    expect(
      formatarMensagemDeTrocaDeProvedor(
        {
          tipo: 'ProvedorTrocado',
          de: 'openrouter',
          para: 'groq',
          modeloDe: 'openrouter/free',
          modeloPara: 'qwen/qwen3.8-27b',
          motivo: 'limite',
          voltaEmSegundos: 19_920,
        },
        base,
      ),
    ).toBe('openrouter → groq (qwen/qwen3.8-27b) · limite atingido, volta às 21:00')
  })
})
