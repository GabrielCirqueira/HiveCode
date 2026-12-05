import { describe, expect, it } from 'bun:test'
import {
  formatarFeedbackDeCopia,
  LIMITE_OSC52_BYTES,
} from '@tui/areaDeTransferencia/AreaDeTransferencia'
import { construirSequenciaOsc52 } from '@tui/areaDeTransferencia/construirSequenciaOsc52'
import {
  codificarEntradaDeCopia,
  criarAreaDeTransferencia,
} from '@tui/areaDeTransferencia/criarAreaDeTransferencia'

describe('AreaDeTransferencia', () => {
  it('gera_sequencia_osc52_com_passthrough_tmux_e_avisa_acima_de_100kb', () => {
    const simples = construirSequenciaOsc52('ola', { TERM_PROGRAM: 'vscode' })
    expect(simples.truncado).toBe(false)
    expect(simples.sequencia).toBe(`\u001b]52;c;${Buffer.from('ola').toString('base64')}\u0007`)

    const tmux = construirSequenciaOsc52('ola', { TMUX: '/tmp/tmux-1000/default,1,0' })
    expect(tmux.sequencia.startsWith('\u001bPtmux;\u001b\u001b]52;c;')).toBe(true)
    expect(tmux.sequencia.endsWith('\u0007\u001b\\')).toBe(true)

    const grande = construirSequenciaOsc52('a'.repeat(LIMITE_OSC52_BYTES + 100), {
      SSH_CONNECTION: '1 2 3 4',
    })
    expect(grande.truncado).toBe(true)
  })

  it('usa_osc52_em_ssh_sem_chamar_comandos_locais_e_recorre_a_nativos_sem_osc52', async () => {
    const escritas: string[] = []
    const comandosChamados: string[] = []

    const ssh = criarAreaDeTransferencia({
      ambiente: { SSH_TTY: '/dev/pts/0' },
      escreverTerminal: (seq) => escritas.push(seq),
      executarComando: async (cmd) => {
        comandosChamados.push(cmd.join(' '))
        return true
      },
    })
    const resSsh = await ssh.copiar('texto remoto')
    expect(resSsh).toEqual({ sucesso: true, caracteres: 12 })
    expect(escritas).toHaveLength(1)
    expect(comandosChamados).toHaveLength(0)
    expect(formatarFeedbackDeCopia(resSsh)).toBe('Copiado ✓ (12 caracteres)')

    const local = criarAreaDeTransferencia({
      ambiente: { WAYLAND_DISPLAY: 'wayland-0' },
      plataforma: 'linux',
      escreverTerminal: () => {},
      executarComando: async (cmd) => {
        comandosChamados.push(cmd.join(' '))
        return cmd[0] === 'xclip'
      },
    })
    const resLocal = await local.copiar('abc')
    expect(resLocal).toEqual({ sucesso: true, caracteres: 3 })
    expect(comandosChamados).toEqual(['wl-copy', 'xclip -selection clipboard'])

    const semFerramenta = criarAreaDeTransferencia({
      ambiente: {},
      plataforma: 'linux',
      executarComando: async () => false,
    })
    const resFalha = await semFerramenta.copiar('abc')
    expect(resFalha.sucesso).toBe(false)
    expect(formatarFeedbackDeCopia(resFalha)).toContain('Não foi possível copiar')
  })

  it('grava_clip_exe_em_utf16le_com_bom_e_deixa_os_outros_em_utf8', () => {
    const texto = 'ação — usuário ◆'
    const clip = codificarEntradaDeCopia(['clip.exe'], texto)
    const caminho = codificarEntradaDeCopia(['/mnt/c/Windows/System32/clip.exe'], texto)
    expect(clip).toEqual(caminho)
    expect(Buffer.isBuffer(clip)).toBe(true)
    if (!Buffer.isBuffer(clip)) {
      return
    }
    expect(clip.subarray(0, 2)).toEqual(Buffer.from([0xff, 0xfe]))
    expect(clip.subarray(2).toString('utf16le')).toBe(texto)
    expect(codificarEntradaDeCopia(['wl-copy'], texto)).toBe(texto)
    expect(codificarEntradaDeCopia(['pbcopy'], texto)).toBe(texto)
  })
})
