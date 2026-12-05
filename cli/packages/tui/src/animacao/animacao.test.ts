import { describe, expect, it } from 'bun:test'
import {
  calcularBrilhoDoTexto,
  escolherVerboRotativo,
  formatarBarraDePasso,
  formatarContadorDeAtividade,
  obterIntervaloDeAnimacaoMs,
  obterQuadroDoSpinner,
  QUADROS_ASCII,
  QUADROS_BRAILLE,
  resolverModoDeAnimacao,
} from '@tui/animacao/quadrosDeAnimacao'

describe('animacao (quadros, brilho, verbos e indicadores)', () => {
  it('respeita_variaveis_de_ambiente_e_fallback_ascii', () => {
    expect(resolverModoDeAnimacao('completas', { HIVECODE_SEM_ANIMACAO: '1' })).toBe('nenhuma')
    expect(resolverModoDeAnimacao('completas', { NO_COLOR: '1' })).toBe('nenhuma')
    expect(resolverModoDeAnimacao('reduzidas', {})).toBe('reduzidas')

    expect(obterIntervaloDeAnimacaoMs('completas')).toBe(83)
    expect(obterIntervaloDeAnimacaoMs('reduzidas')).toBe(250)
    expect(obterIntervaloDeAnimacaoMs('nenhuma')).toBeUndefined()

    expect(obterQuadroDoSpinner(1, 'braille', true)).toBe(QUADROS_BRAILLE[1])
    expect(obterQuadroDoSpinner(1, 'braille', false)).toBe(QUADROS_ASCII[1])
    expect(obterQuadroDoSpinner(-1, 'braille', true)).toBe(QUADROS_BRAILLE[0])
  })

  it('destaca_letras_do_brilho_e_rotaciona_verbos_sem_repeticao_imediata', () => {
    const letrasAnimadas = calcularBrilhoDoTexto('Pensando', 2, true)
    expect(letrasAnimadas.some((l) => l.destaque)).toBe(true)

    const letrasEstaticas = calcularBrilhoDoTexto('Pensando', 2, false)
    expect(letrasEstaticas.every((l) => !l.destaque)).toBe(true)

    let anterior: string | undefined
    for (let i = 0; i < 8; i++) {
      const atual = escolherVerboRotativo(i, anterior)
      expect(atual).not.toBe(anterior)
      anterior = atual
    }
    expect(escolherVerboRotativo(0, 'Pensando')).not.toBe('Pensando')
  })

  it('exibe_contador_apos_3_segundos_e_formata_tokens_e_barra_de_passo', () => {
    expect(formatarContadorDeAtividade(2, 500, '·', true)).toBe('')
    expect(formatarContadorDeAtividade(12, 1420, '·', true)).toBe('12s · ↓ 1,4k tokens')
    expect(formatarContadorDeAtividade(5, 320, '|', false)).toBe('5s | v 320 tokens')

    expect(formatarBarraDePasso(3, 20, true)).toContain('passo 3/20')
    expect(formatarBarraDePasso(3, 20, false)).toContain('#')
  })
})
