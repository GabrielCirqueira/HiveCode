import { describe, expect, it } from 'bun:test'
import { calcularLayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'

describe('calcularLayoutDoTerminal', () => {
  it('distribui_alturas_limpamente_e_reserva_painel_quando_aberto', () => {
    const amplo = calcularLayoutDoTerminal({ largura: 120, altura: 36, painelAberto: true })
    expect(amplo.modoCompacto).toBe(false)
    expect(amplo.mostrarAtalhos).toBe(true)
    expect(amplo.painelVisivel).toBe(true)
    expect(amplo.larguraPainel).toBeGreaterThan(0)
    expect(amplo.larguraConversa + amplo.larguraPainel).toBe(120)
    expect(
      amplo.alturaCabecalho +
        amplo.alturaAbas +
        amplo.alturaConversa +
        amplo.alturaEntrada +
        amplo.alturaSugestoes +
        amplo.alturaStatus,
    ).toBe(36)

    const medio = calcularLayoutDoTerminal({ largura: 72, altura: 22 })
    expect(medio.modoCompacto).toBe(false)
    expect(medio.mostrarAtalhos).toBe(false)
    expect(medio.painelVisivel).toBe(false)
  })

  it('ativa_modo_compacto_e_esconde_painel_em_terminal_estreito', () => {
    const compacto = calcularLayoutDoTerminal({
      largura: 52,
      altura: 14,
      painelAberto: true,
    })
    expect(compacto.modoCompacto).toBe(true)
    expect(compacto.painelVisivel).toBe(false)
    expect(compacto.alturaCabecalho).toBe(1)
    expect(
      compacto.alturaCabecalho +
        compacto.alturaAbas +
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

  it('reserva_altura_exata_para_linha_de_atividade_e_painel_de_aprovacao', () => {
    const comAprovacao = calcularLayoutDoTerminal({
      largura: 100,
      altura: 30,
      atividadeVisivel: true,
      aprovacaoVisivel: true,
      linhasDaAprovacao: 7,
    })
    expect(comAprovacao.alturaAtividade).toBe(1)
    expect(comAprovacao.alturaAprovacao).toBe(7)
    expect(
      comAprovacao.alturaCabecalho +
        comAprovacao.alturaAbas +
        comAprovacao.alturaConversa +
        comAprovacao.alturaAtividade +
        comAprovacao.alturaAprovacao +
        comAprovacao.alturaEntrada +
        comAprovacao.alturaSugestoes +
        comAprovacao.alturaStatus,
    ).toBe(30)
  })
})
