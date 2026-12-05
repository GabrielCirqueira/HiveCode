import { LIMITE_OSC52_BYTES } from '@tui/areaDeTransferencia/AreaDeTransferencia'

export type AmbienteDeCopia = Readonly<Record<string, string | undefined>>

const TERMINAIS_OSC52 = ['vscode', 'iTerm.app', 'WezTerm', 'Apple_Terminal', 'ghostty']

export function estaEmSsh(ambiente: AmbienteDeCopia): boolean {
  return Boolean(ambiente.SSH_CONNECTION || ambiente.SSH_CLIENT || ambiente.SSH_TTY)
}

function estaEmTmux(ambiente: AmbienteDeCopia): boolean {
  return Boolean(ambiente.TMUX)
}

export function suportaOsc52(ambiente: AmbienteDeCopia): boolean {
  if (estaEmSsh(ambiente) || estaEmTmux(ambiente)) {
    return true
  }
  if (ambiente.KITTY_WINDOW_ID || ambiente.WT_SESSION || ambiente.ALACRITTY_WINDOW_ID) {
    return true
  }
  const programa = ambiente.TERM_PROGRAM ?? ''
  if (TERMINAIS_OSC52.includes(programa)) {
    return true
  }
  const term = ambiente.TERM ?? ''
  return term.includes('kitty') || term.includes('alacritty') || term.includes('wezterm')
}

export function construirSequenciaOsc52(
  texto: string,
  ambiente: AmbienteDeCopia,
): { readonly sequencia: string; readonly truncado: boolean } {
  const bytes = Buffer.from(texto, 'utf8')
  const truncado = bytes.byteLength > LIMITE_OSC52_BYTES
  const fatia = truncado ? bytes.subarray(0, LIMITE_OSC52_BYTES) : bytes
  const base64 = fatia.toString('base64')
  const osc52 = `\u001b]52;c;${base64}\u0007`
  if (estaEmTmux(ambiente)) {
    return { sequencia: `\u001bPtmux;\u001b${osc52}\u001b\\`, truncado }
  }
  return { sequencia: osc52, truncado }
}
