import type {
  AreaDeTransferencia,
  ResultadoDeCopia,
} from '@tui/areaDeTransferencia/AreaDeTransferencia'
import {
  type AmbienteDeCopia,
  construirSequenciaOsc52,
  estaEmSsh,
  suportaOsc52,
} from '@tui/areaDeTransferencia/construirSequenciaOsc52'

type ExecutorDeComandoDeCopia = (comando: readonly string[], entrada: string) => Promise<boolean>

export type OpcoesDeAreaDeTransferencia = {
  readonly ambiente?: AmbienteDeCopia
  readonly plataforma?: NodeJS.Platform
  readonly escreverTerminal?: (sequencia: string) => void
  readonly executarComando?: ExecutorDeComandoDeCopia
}

function listarComandosNativosDeCopia(
  plataforma: NodeJS.Platform,
  ambiente: AmbienteDeCopia,
): readonly (readonly string[])[] {
  if (plataforma === 'darwin') {
    return [['pbcopy']]
  }
  if (plataforma === 'win32') {
    return [['clip.exe']]
  }
  const lista: (readonly string[])[] = []
  if (ambiente.WSL_DISTRO_NAME) {
    lista.push(['clip.exe'])
  }
  if (ambiente.WAYLAND_DISPLAY) {
    lista.push(['wl-copy'])
  }
  lista.push(['xclip', '-selection', 'clipboard'], ['xsel', '-b'], ['wl-copy'])
  return lista
}

function ehClipDoWindows(comando: readonly string[]): boolean {
  const nome = comando[0]?.split(/[/\\]/).pop()?.toLowerCase() ?? ''
  return nome === 'clip.exe' || nome === 'clip'
}

export function codificarEntradaDeCopia(
  comando: readonly string[],
  entrada: string,
): string | Uint8Array {
  if (!ehClipDoWindows(comando)) {
    return entrada
  }
  return Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(entrada, 'utf16le')])
}

async function executarComandoComBun(
  comando: readonly string[],
  entrada: string,
): Promise<boolean> {
  try {
    const processo = Bun.spawn([...comando], {
      stdin: 'pipe',
      stdout: 'ignore',
      stderr: 'ignore',
    })
    processo.stdin.write(codificarEntradaDeCopia(comando, entrada))
    processo.stdin.end()
    return (await processo.exited) === 0
  } catch {
    return false
  }
}

async function tentarComandosNativos(
  comandos: readonly (readonly string[])[],
  executor: ExecutorDeComandoDeCopia,
  texto: string,
): Promise<boolean> {
  for (const comando of comandos) {
    if (await executor(comando, texto)) {
      return true
    }
  }
  return false
}

async function copiarViaOsc52(
  texto: string,
  ambiente: AmbienteDeCopia,
  plataforma: NodeJS.Platform,
  acoes: {
    readonly escrever: (sequencia: string) => void
    readonly executar: ExecutorDeComandoDeCopia
  },
): Promise<ResultadoDeCopia> {
  const { sequencia, truncado } = construirSequenciaOsc52(texto, ambiente)
  acoes.escrever(sequencia)
  if (!estaEmSsh(ambiente)) {
    await tentarComandosNativos(
      listarComandosNativosDeCopia(plataforma, ambiente),
      acoes.executar,
      texto,
    )
  }
  return {
    sucesso: true,
    caracteres: texto.length,
    ...(truncado ? { aviso: 'truncado a 100 KB no OSC 52' } : {}),
  }
}

export function criarAreaDeTransferencia(
  opcoes: OpcoesDeAreaDeTransferencia = {},
): AreaDeTransferencia {
  const ambiente = opcoes.ambiente ?? {}
  const plataforma = opcoes.plataforma ?? process.platform
  const escrever =
    opcoes.escreverTerminal ??
    ((sequencia: string) => {
      if (process.stdout.isTTY) {
        process.stdout.write(sequencia)
      }
    })
  const executar = opcoes.executarComando ?? executarComandoComBun

  return {
    async copiar(texto: string): Promise<ResultadoDeCopia> {
      if (texto.length === 0) {
        return { sucesso: false, motivo: 'nada selecionado' }
      }
      if (suportaOsc52(ambiente)) {
        return await copiarViaOsc52(texto, ambiente, plataforma, { escrever, executar })
      }
      const copiou = await tentarComandosNativos(
        listarComandosNativosDeCopia(plataforma, ambiente),
        executar,
        texto,
      )
      return copiou
        ? { sucesso: true, caracteres: texto.length }
        : { sucesso: false, motivo: 'nenhuma ferramenta de área de transferência disponível' }
    },
  }
}
