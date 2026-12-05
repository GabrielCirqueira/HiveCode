import { describe, expect, it } from 'bun:test'
import {
  AVISO_CONFIRMAR_SAIDA,
  decidirAcaoDoCtrlC,
  JANELA_DE_CONFIRMACAO_DE_SAIDA_MS,
} from '@tui/teclado/decidirAcaoDoCtrlC'

describe('decidirAcaoDoCtrlC', () => {
  it('avalia_prioridades_em_ordem_e_respeita_janela_de_dois_segundos', () => {
    expect(
      decidirAcaoDoCtrlC({
        temSelecao: true,
        ocupado: true,
        entradaVazia: false,
        saidaArmadaAte: 9_999,
        agoraEmMs: 1_000,
      }),
    ).toEqual({ tipo: 'copiar_selecao' })

    expect(
      decidirAcaoDoCtrlC({
        temSelecao: false,
        ocupado: true,
        entradaVazia: false,
        saidaArmadaAte: 9_999,
        agoraEmMs: 1_000,
      }),
    ).toEqual({ tipo: 'interromper' })

    expect(
      decidirAcaoDoCtrlC({
        temSelecao: false,
        ocupado: false,
        entradaVazia: false,
        saidaArmadaAte: 9_999,
        agoraEmMs: 1_000,
      }),
    ).toEqual({ tipo: 'limpar_entrada' })

    const armado = decidirAcaoDoCtrlC({
      temSelecao: false,
      ocupado: false,
      entradaVazia: true,
      agoraEmMs: 1_000,
    })
    expect(armado).toEqual({
      tipo: 'armar_saida',
      armadaAte: 1_000 + JANELA_DE_CONFIRMACAO_DE_SAIDA_MS,
      aviso: AVISO_CONFIRMAR_SAIDA,
    })

    expect(
      decidirAcaoDoCtrlC({
        temSelecao: false,
        ocupado: false,
        entradaVazia: true,
        saidaArmadaAte: 3_000,
        agoraEmMs: 2_500,
      }),
    ).toEqual({ tipo: 'sair' })

    expect(
      decidirAcaoDoCtrlC({
        temSelecao: false,
        ocupado: false,
        entradaVazia: true,
        saidaArmadaAte: 3_000,
        agoraEmMs: 3_001,
      }),
    ).toEqual({
      tipo: 'armar_saida',
      armadaAte: 5_001,
      aviso: AVISO_CONFIRMAR_SAIDA,
    })
  })
})
