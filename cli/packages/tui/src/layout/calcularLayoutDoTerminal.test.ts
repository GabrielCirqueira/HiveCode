import { describe, expect, it } from 'bun:test'
import { calcularLayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'

describe('calcularLayoutDoTerminal', () => {
  it('distribui_alturas_limpamente_em_terminal_padrao_e_oculta_atalhos_em_largura_media', () => {
    const amplo = calcularLayoutDoTerminal({ largura: 120, altura: 36 })
    expect(amplo.modoCompacto).toBe(false)
    expect(amplo.mostrarAtalhos).toBe(true)
    expect(
      amplo.alturaCabecalho +
        amplo.alturaConversa +
        amplo.alturaEntrada +
        amplo.alturaSugestoes +
        amplo.alturaStatus,
    ).toBe(36)

    const medio = calcularLayoutDoTerminal({ largura: 72, altura: 22 })
    expect(medio.modoCompacto).toBe(false)
    expect(medio.mostrarAtalhos).toBe(false)
  })

  it('ativa_modo_compacto_e_respeita_limites_minimos_ao_redimensionar_para_pequeno', () => {
    const compacto = calcularLayoutDoTerminal({ largura: 52, altura: 14 })
    expect(compacto.modoCompacto).toBe(true)
    expect(compacto.alturaCabecalho).toBe(1)
    expect(
      compacto.alturaCabecalho +
        compacto.alturaConversa +
        compacto.alturaEntrada +
        compacto.alturaSugestoes +
        compacto.alturaStatus,
    ).toBe(14)

    const minusculo = calcularLayoutDoTerminal({ largura: 10, altura: 4 })
    expect(minusculo.largura).toBe(20)
    expect(minusculo.altura).toBe(8)
    expect(minusculo.alturaConversa).toBeGreaterThanOrEqual(2)
  })
})
