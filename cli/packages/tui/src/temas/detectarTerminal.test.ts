import { describe, expect, it } from 'bun:test'
import {
  detectarCapacidadesDoTerminal,
  detectarModoDeCor,
  detectarSuporteUnicode,
  detectarTemaSugerido,
} from '@tui/temas/detectarTerminal'
import { obterIconesDoTerminal } from '@tui/temas/iconesDoTerminal'
import { alternarNomeDoTema, obterTema } from '@tui/temas/obterTema'
import { PALETA_GELO_ESCURO } from '@tui/temas/paletaGelo'
import { PALETA_HONEY_CLARO, PALETA_HONEY_ESCURO, PALETA_SEM_COR } from '@tui/temas/paletaHoney'
import { PALETA_NEON_GRID_CLARO, PALETA_NEON_GRID_ESCURO } from '@tui/temas/paletaNeonGrid'
import { PALETA_TERMINAL_VERDE_ESCURO } from '@tui/temas/paletaTerminalVerde'

describe('deteccao de terminal, icones e temas honey/dark', () => {
  it('detecta_modo_de_cor_conforme_variaveis_do_terminal', () => {
    expect(detectarModoDeCor({ NO_COLOR: '1', COLORTERM: 'truecolor' })).toBe('sem_cor')
    expect(detectarModoDeCor({ TERM: 'dumb' })).toBe('sem_cor')
    expect(detectarModoDeCor({ COLORTERM: 'truecolor' })).toBe('truecolor')
    expect(detectarModoDeCor({ COLORTERM: '24bit' })).toBe('truecolor')
    expect(detectarModoDeCor({ TERM: 'xterm-256color' })).toBe('ansi256')
    expect(detectarModoDeCor({ TERM: 'xterm' })).toBe('basico')
  })

  it('detecta_suporte_a_unicode_e_fornece_icones_ascii_para_terminais_simples', () => {
    expect(detectarSuporteUnicode({ LANG: 'pt_BR.UTF-8', TERM: 'xterm-256color' })).toBe(true)
    expect(detectarSuporteUnicode({ WT_SESSION: 'abc' })).toBe(true)
    expect(detectarSuporteUnicode({ LANG: 'pt_BR.UTF-8', TERM: 'dumb' })).toBe(false)
    expect(detectarSuporteUnicode({ LANG: 'pt_BR.UTF-8', TERM: 'linux' })).toBe(false)
    expect(detectarSuporteUnicode({})).toBe(false)

    const unicode = obterIconesDoTerminal(true)
    const ascii = obterIconesDoTerminal(false)
    expect(unicode.marca).toBe('◆')
    expect(ascii.marca).toBe('*')
    for (const simbolo of Object.values(ascii)) {
      expect(/^[\x20-\x7E]+$/.test(simbolo)).toBe(true)
    }
  })

  it('detecta_tema_sugerido_e_alterna_entre_honey_escuro_claro_e_sem_cor', () => {
    expect(detectarTemaSugerido({ HIVECODE_TEMA: 'claro' })).toBe('claro')
    expect(detectarTemaSugerido({ HIVECODE_TEMA: 'dark' })).toBe('escuro')
    expect(detectarTemaSugerido({ COLORFGBG: '0;15' })).toBe('claro')
    expect(detectarTemaSugerido({ COLORFGBG: '15;0' })).toBe('escuro')
    expect(detectarTemaSugerido({})).toBe('escuro')

    expect(alternarNomeDoTema('escuro')).toBe('claro')
    expect(alternarNomeDoTema('claro')).toBe('escuro')

    const rico = detectarCapacidadesDoTerminal(
      { COLORTERM: 'truecolor', LANG: 'en_US.UTF-8' },
      { largura: 120, altura: 40 },
    )
    const escuro = obterTema('escuro', rico)
    const claro = obterTema('claro', rico)
    expect(escuro.paleta).toEqual(PALETA_NEON_GRID_ESCURO)
    expect(claro.paleta).toEqual(PALETA_NEON_GRID_CLARO)
    expect(escuro.formaDasBordas).toBe('reta')
    expect(escuro.estiloDeBorda).toBe('single')
    expect(escuro.caracteresDeBorda.cantoSE).toBe('┌')
    expect(obterTema('verde', rico).paleta).toEqual(PALETA_TERMINAL_VERDE_ESCURO)
    expect(obterTema('gelo', rico).paleta).toEqual(PALETA_GELO_ESCURO)
    expect(obterTema('honey', rico).paleta).toEqual(PALETA_HONEY_ESCURO)
    expect(obterTema('honey-claro', rico).paleta).toEqual(PALETA_HONEY_CLARO)
    expect(obterTema('honey', rico).estiloDeBorda).toBe('rounded')

    const simples = detectarCapacidadesDoTerminal({ NO_COLOR: '1', TERM: 'dumb' })
    const semCor = obterTema('escuro', simples)
    expect(semCor.paleta).toEqual(PALETA_SEM_COR)
    expect(semCor.estiloDeBorda).toBe('single')
    expect(semCor.caracteresDeBorda.cantoSE).toBe('+')
  })
})
