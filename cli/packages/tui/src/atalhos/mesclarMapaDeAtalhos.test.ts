import { describe, expect, it } from 'bun:test'
import { ATALHOS_PADRAO, DESCRICAO_DAS_ACOES } from '@tui/atalhos/MapaDeAtalhos'
import {
  listarAtalhosParaAjuda,
  mesclarMapaDeAtalhos,
  resolverAcaoDeAtalho,
} from '@tui/atalhos/mesclarMapaDeAtalhos'
import { filtrarItensDaPaleta, montarItensDaPaleta } from '@tui/paleta/itensDaPaleta'

describe('mapa de atalhos e paleta', () => {
  it('mescla_atalhos_personalizados_resolve_teclas_e_filtra_a_paleta', () => {
    const mesclado = mesclarMapaDeAtalhos({
      abrir_paleta: 'ctrl+p',
      inexistente: 'ctrl+x',
      interromper: 10,
    })
    expect(mesclado.mapa.abrir_paleta).toEqual(['ctrl+p'])
    expect(mesclado.mapa.interromper).toEqual(ATALHOS_PADRAO.interromper)
    expect(mesclado.avisos.length).toBe(2)

    expect(
      resolverAcaoDeAtalho(mesclado.mapa, {
        name: 'k',
        sequence: 'k',
        ctrl: true,
        meta: false,
        shift: false,
        option: false,
      }),
    ).toBeUndefined()
    expect(
      resolverAcaoDeAtalho(mesclado.mapa, {
        name: 'p',
        sequence: 'p',
        ctrl: true,
        meta: false,
        shift: false,
        option: false,
      }),
    ).toBe('abrir_paleta')

    const ajuda = listarAtalhosParaAjuda(mesclado.mapa)
    expect(
      ajuda.some((item) => item.acao === 'abrir_paleta' && item.combinacoes.includes('Ctrl+P')),
    ).toBe(true)

    const itens = montarItensDaPaleta(
      [
        { nome: 'modelo', descricao: 'Troca o modelo', uso: '/modelo [id]' },
        { nome: 'ajuda', descricao: 'Ajuda', uso: '/ajuda' },
      ],
      mesclado.mapa,
      DESCRICAO_DAS_ACOES,
    )
    expect(itens.some((item) => item.rotulo === '/ajuda')).toBe(false)
    expect(filtrarItensDaPaleta(itens, 'interromper').map((item) => item.id)).toContain(
      'acao-interromper',
    )
    expect(filtrarItensDaPaleta(itens, 'modelo')[0]?.rotulo).toBe('/modelo')
  })
})
