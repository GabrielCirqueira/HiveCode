import { obterIconesDoTerminal } from '@tui/temas/iconesDoTerminal'
import { PALETA_GELO_CLARO, PALETA_GELO_ESCURO } from '@tui/temas/paletaGelo'
import { PALETA_HONEY_CLARO, PALETA_HONEY_ESCURO, PALETA_SEM_COR } from '@tui/temas/paletaHoney'
import { PALETA_NEON_GRID_CLARO, PALETA_NEON_GRID_ESCURO } from '@tui/temas/paletaNeonGrid'
import {
  PALETA_TERMINAL_VERDE_CLARO,
  PALETA_TERMINAL_VERDE_ESCURO,
} from '@tui/temas/paletaTerminalVerde'
import type {
  CapacidadesDoTerminal,
  CaracteresDeBorda,
  FamiliaDoTema,
  NomeDoTema,
  PaletaDeCores,
  TemaDoHivecode,
  VarianteDoTema,
} from '@tui/temas/TemaDoHivecode'

const BORDAS_RETAS: CaracteresDeBorda = {
  cantoSE: '┌',
  cantoSD: '┐',
  cantoIE: '└',
  cantoID: '┘',
  horizontal: '─',
  vertical: '│',
  juncaoE: '├',
  juncaoD: '┤',
}

const BORDAS_ASCII: CaracteresDeBorda = {
  cantoSE: '+',
  cantoSD: '+',
  cantoIE: '+',
  cantoID: '+',
  horizontal: '-',
  vertical: '|',
  juncaoE: '+',
  juncaoD: '+',
}

function decomporNomeDoTema(nome: NomeDoTema): {
  readonly familia: FamiliaDoTema
  readonly variante: VarianteDoTema
} {
  switch (nome) {
    case 'claro':
    case 'neon-claro':
      return { familia: 'neon', variante: 'claro' }
    case 'verde':
      return { familia: 'verde', variante: 'escuro' }
    case 'verde-claro':
      return { familia: 'verde', variante: 'claro' }
    case 'gelo':
      return { familia: 'gelo', variante: 'escuro' }
    case 'gelo-claro':
      return { familia: 'gelo', variante: 'claro' }
    case 'honey':
      return { familia: 'honey', variante: 'escuro' }
    case 'honey-claro':
      return { familia: 'honey', variante: 'claro' }
    default:
      return { familia: 'neon', variante: 'escuro' }
  }
}

export function normalizarNomeDoTema(valor?: string): NomeDoTema | undefined {
  if (!valor) {
    return undefined
  }
  const limpo = valor.trim().toLowerCase()
  const mapa: Readonly<Record<string, NomeDoTema>> = {
    escuro: 'escuro',
    dark: 'escuro',
    claro: 'claro',
    light: 'claro',
    neon: 'neon',
    'neon-claro': 'neon-claro',
    verde: 'verde',
    'verde-claro': 'verde-claro',
    gelo: 'gelo',
    'gelo-claro': 'gelo-claro',
    honey: 'honey',
    'honey-claro': 'honey-claro',
  }
  return mapa[limpo]
}

function selecionarPaleta(
  familia: FamiliaDoTema,
  variante: VarianteDoTema,
  capacidades: CapacidadesDoTerminal,
): PaletaDeCores {
  if (capacidades.modoDeCor === 'sem_cor') {
    return PALETA_SEM_COR
  }
  const claro = variante === 'claro'
  switch (familia) {
    case 'neon':
      return claro ? PALETA_NEON_GRID_CLARO : PALETA_NEON_GRID_ESCURO
    case 'verde':
      return claro ? PALETA_TERMINAL_VERDE_CLARO : PALETA_TERMINAL_VERDE_ESCURO
    case 'gelo':
      return claro ? PALETA_GELO_CLARO : PALETA_GELO_ESCURO
    case 'honey':
      return claro ? PALETA_HONEY_CLARO : PALETA_HONEY_ESCURO
  }
}

export function alternarNomeDoTema(atual: NomeDoTema): NomeDoTema {
  const { familia, variante } = decomporNomeDoTema(atual)
  const proxima = variante === 'escuro' ? 'claro' : 'escuro'
  if (atual === 'escuro' || atual === 'claro') {
    return proxima
  }
  return proxima === 'claro' ? (`${familia}-claro` as NomeDoTema) : familia
}

export function obterTema(nome: NomeDoTema, capacidades: CapacidadesDoTerminal): TemaDoHivecode {
  const { familia, variante } = decomporNomeDoTema(nome)
  const ehHoney = familia === 'honey'
  return {
    nome,
    familia,
    variante,
    modoDeCor: capacidades.modoDeCor,
    suportaUnicode: capacidades.suportaUnicode,
    formaDasBordas: ehHoney ? 'arredondada' : 'reta',
    estiloDeRotulo: ehHoney ? 'simples' : 'colchetes',
    caracteresDeBorda: capacidades.suportaUnicode ? BORDAS_RETAS : BORDAS_ASCII,
    destaqueLateral: capacidades.suportaUnicode ? '▌' : '|',
    separador: capacidades.suportaUnicode ? '━' : '-',
    paleta: selecionarPaleta(familia, variante, capacidades),
    icones: obterIconesDoTerminal(capacidades.suportaUnicode),
    estiloDeBorda: ehHoney && capacidades.suportaUnicode ? 'rounded' : 'single',
  }
}
