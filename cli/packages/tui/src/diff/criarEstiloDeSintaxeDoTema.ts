import { RGBA, SyntaxStyle } from '@opentui/core'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type EstiloVisualDeDiff = {
  readonly syntaxStyle: SyntaxStyle
  readonly addedBg: string
  readonly removedBg: string
  readonly contextBg: string
  readonly addedSignColor: string
  readonly removedSignColor: string
  readonly lineNumberFg: string
  readonly lineNumberBg: string
}

function criarSyntaxStyleDoTema(tema: TemaDoHivecode): SyntaxStyle {
  const { paleta } = tema
  return SyntaxStyle.fromStyles({
    default: { fg: RGBA.fromHex(paleta.textoPrincipal) },
    keyword: { fg: RGBA.fromHex(paleta.melBrilho), bold: true },
    string: { fg: RGBA.fromHex(paleta.sucesso) },
    number: { fg: RGBA.fromHex(paleta.aviso) },
    comment: { fg: RGBA.fromHex(paleta.textoSuave), italic: true },
    type: { fg: RGBA.fromHex(paleta.mel) },
    function: { fg: RGBA.fromHex(paleta.melBrilho) },
  })
}

export function criarEstiloVisualDeDiff(tema: TemaDoHivecode): EstiloVisualDeDiff {
  const syntaxStyle = criarSyntaxStyleDoTema(tema)
  if (tema.modoDeCor === 'sem_cor') {
    return {
      syntaxStyle,
      addedBg: 'transparent',
      removedBg: 'transparent',
      contextBg: 'transparent',
      addedSignColor: '#FFFFFF',
      removedSignColor: '#CCCCCC',
      lineNumberFg: '#888888',
      lineNumberBg: 'transparent',
    }
  }
  if (tema.nome === 'claro') {
    return {
      syntaxStyle,
      addedBg: '#DCFCE7',
      removedBg: '#FEE2E2',
      contextBg: tema.paleta.fundoEntrada,
      addedSignColor: tema.paleta.sucesso,
      removedSignColor: tema.paleta.erro,
      lineNumberFg: tema.paleta.textoSuave,
      lineNumberBg: tema.paleta.fundoSuperficie,
    }
  }
  return {
    syntaxStyle,
    addedBg: '#132A1E',
    removedBg: '#32181B',
    contextBg: tema.paleta.fundoElevado,
    addedSignColor: tema.paleta.sucesso,
    removedSignColor: tema.paleta.erro,
    lineNumberFg: tema.paleta.textoSuave,
    lineNumberBg: tema.paleta.fundoSuperficie,
  }
}
