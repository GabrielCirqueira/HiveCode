import { obterIconesDoTerminal } from '@tui/temas/iconesDoTerminal'
import { PALETA_HONEY_CLARO, PALETA_HONEY_ESCURO, PALETA_SEM_COR } from '@tui/temas/paletaHoney'
import type {
  CapacidadesDoTerminal,
  NomeDoTema,
  PaletaDeCores,
  TemaDoHivecode,
} from '@tui/temas/TemaDoHivecode'

function selecionarPaleta(nome: NomeDoTema, capacidades: CapacidadesDoTerminal): PaletaDeCores {
  if (capacidades.modoDeCor === 'sem_cor') {
    return PALETA_SEM_COR
  }
  return nome === 'claro' ? PALETA_HONEY_CLARO : PALETA_HONEY_ESCURO
}

export function alternarNomeDoTema(atual: NomeDoTema): NomeDoTema {
  return atual === 'escuro' ? 'claro' : 'escuro'
}

export function obterTema(nome: NomeDoTema, capacidades: CapacidadesDoTerminal): TemaDoHivecode {
  return {
    nome,
    modoDeCor: capacidades.modoDeCor,
    suportaUnicode: capacidades.suportaUnicode,
    paleta: selecionarPaleta(nome, capacidades),
    icones: obterIconesDoTerminal(capacidades.suportaUnicode),
    estiloDeBorda: capacidades.suportaUnicode ? 'rounded' : 'single',
  }
}
