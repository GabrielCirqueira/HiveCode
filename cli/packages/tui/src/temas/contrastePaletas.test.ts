import { describe, expect, it } from 'bun:test'
import { PALETA_GELO_CLARO, PALETA_GELO_ESCURO } from '@tui/temas/paletaGelo'
import { PALETA_HONEY_CLARO, PALETA_HONEY_ESCURO } from '@tui/temas/paletaHoney'
import { PALETA_NEON_GRID_CLARO, PALETA_NEON_GRID_ESCURO } from '@tui/temas/paletaNeonGrid'
import {
  PALETA_TERMINAL_VERDE_CLARO,
  PALETA_TERMINAL_VERDE_ESCURO,
} from '@tui/temas/paletaTerminalVerde'
import type { PaletaDeCores } from '@tui/temas/TemaDoHivecode'

function canalParaLinear(valorHex: string): number {
  const srgb = Number.parseInt(valorHex, 16) / 255
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
}

function luminanciaRelativa(corHex: string): number {
  const limpo = corHex.replace('#', '')
  const r = canalParaLinear(limpo.slice(0, 2))
  const g = canalParaLinear(limpo.slice(2, 4))
  const b = canalParaLinear(limpo.slice(4, 6))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function razaoDeContraste(frente: string, fundo: string): number {
  const l1 = luminanciaRelativa(frente)
  const l2 = luminanciaRelativa(fundo)
  const claro = Math.max(l1, l2)
  const escuro = Math.min(l1, l2)
  return (claro + 0.05) / (escuro + 0.05)
}

const PALETAS: readonly (readonly [string, PaletaDeCores])[] = [
  ['neon_escuro', PALETA_NEON_GRID_ESCURO],
  ['neon_claro', PALETA_NEON_GRID_CLARO],
  ['verde_escuro', PALETA_TERMINAL_VERDE_ESCURO],
  ['verde_claro', PALETA_TERMINAL_VERDE_CLARO],
  ['gelo_escuro', PALETA_GELO_ESCURO],
  ['gelo_claro', PALETA_GELO_CLARO],
  ['honey_escuro', PALETA_HONEY_ESCURO],
  ['honey_claro', PALETA_HONEY_CLARO],
]

const CHAVES_DE_TEXTO: readonly (keyof PaletaDeCores)[] = [
  'textoPrincipal',
  'textoSecundario',
  'textoSuave',
  'mel',
  'melBrilho',
  'destaqueSecundario',
  'usuario',
  'assistente',
  'ferramenta',
  'sucesso',
  'aviso',
  'erro',
]

describe('contraste WCAG das paletas', () => {
  it('garante_razao_minima_4_5_entre_textos_e_fundo_principal_em_todas_as_paletas', () => {
    for (const [nome, paleta] of PALETAS) {
      for (const chave of CHAVES_DE_TEXTO) {
        const razao = razaoDeContraste(paleta[chave], paleta.fundoPrincipal)
        expect(
          razao,
          `Contraste insuficiente em ${nome}.${chave} (${paleta[chave]} sobre ${paleta.fundoPrincipal}): ${razao.toFixed(2)}`,
        ).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
