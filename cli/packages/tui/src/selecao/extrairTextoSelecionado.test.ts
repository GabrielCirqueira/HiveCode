import { describe, expect, it } from 'bun:test'
import {
  extrairTextoSelecionado,
  selecionarLinhaCompleta,
  selecionarPalavraNaLinha,
} from '@tui/selecao/extrairTextoSelecionado'

describe('extrairTextoSelecionado', () => {
  const mapa = ['Primeira linha com texto   ', 'Segunda linha do bloco  ', 'Terceira linha final']

  it('extrai_trecho_em_multiplas_linhas_e_remove_espacos_finais', () => {
    const texto = extrairTextoSelecionado(mapa, {
      inicio: { linha: 0, coluna: 9 },
      fim: { linha: 2, coluna: 8 },
    })
    expect(texto).toBe('linha com texto\nSegunda linha do bloco\nTerceira')
  })

  it('normaliza_selecao_invertida_de_baixo_para_cima', () => {
    const texto = extrairTextoSelecionado(mapa, {
      inicio: { linha: 1, coluna: 7 },
      fim: { linha: 0, coluna: 19 },
    })
    expect(texto).toBe('texto\nSegunda')
  })

  it('seleciona_palavra_no_duplo_clique_e_linha_no_triplo_clique', () => {
    const selecaoPalavra = selecionarPalavraNaLinha(mapa, { linha: 0, coluna: 11 })
    expect(selecaoPalavra).toBeDefined()
    expect(selecaoPalavra ? extrairTextoSelecionado(mapa, selecaoPalavra) : '').toBe('linha')

    const selecaoLinha = selecionarLinhaCompleta(mapa, 1)
    expect(selecaoLinha).toBeDefined()
    expect(selecaoLinha ? extrairTextoSelecionado(mapa, selecaoLinha) : '').toBe(
      'Segunda linha do bloco',
    )
  })
})
