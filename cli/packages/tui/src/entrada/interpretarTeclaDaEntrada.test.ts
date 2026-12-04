import { describe, expect, it } from 'bun:test'
import { criarEstadoDaEntrada } from '@tui/entrada/EstadoDaEntrada'
import {
  interpretarTeclaDaEntrada,
  type TeclaDoTerminal,
} from '@tui/entrada/interpretarTeclaDaEntrada'

function tecla(parcial: Partial<TeclaDoTerminal> & Pick<TeclaDoTerminal, 'name'>): TeclaDoTerminal {
  return {
    sequence: parcial.sequence ?? '',
    ctrl: parcial.ctrl ?? false,
    meta: parcial.meta ?? false,
    shift: parcial.shift ?? false,
    option: parcial.option ?? false,
    name: parcial.name,
  }
}

describe('interpretarTeclaDaEntrada', () => {
  it('quebra_linha_com_shift_enter_e_esc_limpa_ou_fecha_sugestoes', () => {
    const comTexto = { ...criarEstadoDaEntrada(), texto: 'oi', cursor: 2 }
    expect(interpretarTeclaDaEntrada(tecla({ name: 'return', shift: true }), comTexto)).toEqual({
      tipo: 'acao',
      acao: { tipo: 'Inserir', texto: '\n' },
    })
    expect(interpretarTeclaDaEntrada(tecla({ name: 'return' }), comTexto)).toEqual({
      tipo: 'enviar',
    })
    expect(interpretarTeclaDaEntrada(tecla({ name: 'escape' }), comTexto)).toEqual({
      tipo: 'acao',
      acao: { tipo: 'Limpar' },
    })

    const comSugestao = {
      ...criarEstadoDaEntrada(),
      texto: '/a',
      cursor: 2,
      sugestoes: [
        {
          id: '1',
          tipo: 'comando' as const,
          rotulo: '/ajuda',
          descricao: '',
          textoParaInserir: '/ajuda ',
        },
      ],
    }
    expect(interpretarTeclaDaEntrada(tecla({ name: 'escape' }), comSugestao)).toEqual({
      tipo: 'acao',
      acao: { tipo: 'FecharSugestoes' },
    })
    expect(interpretarTeclaDaEntrada(tecla({ name: 'tab' }), comSugestao)).toEqual({
      tipo: 'acao',
      acao: { tipo: 'AceitarSugestao' },
    })
  })
})
