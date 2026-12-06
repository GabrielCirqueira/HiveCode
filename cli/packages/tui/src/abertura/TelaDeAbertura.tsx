import { useKeyboard } from '@opentui/react'
import { aplicarTeclaDaAbertura, type EstadoDaAbertura } from '@tui/abertura/aplicarTeclaDaAbertura'
import type { IoDeAbertura } from '@tui/abertura/IoDeAbertura'
import type { TeclaDoTerminal } from '@tui/entrada/interpretarTeclaDaEntrada'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'
import { useEffect, useRef, useState } from 'react'

const ESTADO_INICIAL: EstadoDaAbertura = {
  titulo: 'Hivecode',
  linhas: ['Abrindo...'],
  modo: 'aguardando',
  prompt: '',
  campo: '',
}

function dicaDoModo(modo: EstadoDaAbertura['modo']): string {
  if (modo === 'simnao') {
    return 's confirma · n recusa · Esc recusa'
  }
  if (modo === 'linha') {
    return 'Enter confirma · Esc cancela'
  }
  return ''
}

function useInicioDaAbertura<T>(
  io: IoDeAbertura | null,
  executar: (io: IoDeAbertura) => Promise<T | null>,
  aoPronto: (valor: T) => void,
  aoCancelar: () => void,
): void {
  useEffect(() => {
    if (!io) {
      return
    }
    let ativo = true
    void executar(io).then((resultado) => {
      if (!ativo) {
        return
      }
      if (resultado) {
        aoPronto(resultado)
        return
      }
      aoCancelar()
    })
    return () => {
      ativo = false
    }
  }, [aoCancelar, aoPronto, executar, io])
}

function useTecladoDaAbertura(
  visaoAtual: { readonly current: EstadoDaAbertura },
  definirVisao: (estado: EstadoDaAbertura) => void,
  pendente: { current: ((valor: string) => void) | null },
  aoCancelar: () => void,
): void {
  useKeyboard((tecla) => {
    const efeito = aplicarTeclaDaAbertura(visaoAtual.current, tecla as TeclaDoTerminal)
    if (efeito.tipo === 'cancelar') {
      aoCancelar()
      return
    }
    definirVisao(efeito.estado)
    if (efeito.tipo === 'responder') {
      pendente.current?.(efeito.valor)
      pendente.current = null
    }
  })
}

function useFluxoDaAbertura<T>(
  executar: (io: IoDeAbertura) => Promise<T | null>,
  aoPronto: (valor: T) => void,
  aoCancelar: () => void,
): EstadoDaAbertura {
  const [visao, definirVisao] = useState(ESTADO_INICIAL)
  const pendente = useRef<((valor: string) => void) | null>(null)
  const visaoAtual = useRef(visao)
  visaoAtual.current = visao
  const io = useRef<IoDeAbertura | null>(null)
  if (!io.current) {
    io.current = criarIo(definirVisao, pendente)
  }
  useInicioDaAbertura(io.current, executar, aoPronto, aoCancelar)
  useTecladoDaAbertura(visaoAtual, definirVisao, pendente, aoCancelar)
  return visao
}

export function TelaDeAbertura<T>({
  tema,
  largura,
  altura,
  executar,
  aoPronto,
  aoCancelar,
}: {
  readonly tema: TemaDoHivecode
  readonly largura: number
  readonly altura: number
  readonly executar: (io: IoDeAbertura) => Promise<T | null>
  readonly aoPronto: (valor: T) => void
  readonly aoCancelar: () => void
}) {
  const visao = useFluxoDaAbertura(executar, aoPronto, aoCancelar)
  return <PainelDaAbertura tema={tema} largura={largura} altura={altura} visao={visao} />
}

function criarIo(
  definirVisao: (valor: EstadoDaAbertura | ((atual: EstadoDaAbertura) => EstadoDaAbertura)) => void,
  pendente: { current: ((valor: string) => void) | null },
): IoDeAbertura {
  return {
    definirTitulo: (titulo) => definirVisao((atual) => ({ ...atual, titulo })),
    definirLinhas: (linhas) =>
      definirVisao((atual) => ({ ...atual, linhas, modo: 'aguardando', prompt: '', campo: '' })),
    lerLinha: (prompt) =>
      new Promise((resolve) => {
        definirVisao((atual) => ({ ...atual, modo: 'linha', prompt, campo: '' }))
        pendente.current = resolve
      }),
    confirmar: (pergunta) =>
      new Promise((resolve) => {
        definirVisao((atual) => ({ ...atual, modo: 'simnao', prompt: pergunta, campo: '' }))
        pendente.current = (valor) => resolve(valor !== 'n' && valor !== '')
      }),
  }
}

function PainelDaAbertura({
  tema,
  largura,
  altura,
  visao,
}: {
  readonly tema: TemaDoHivecode
  readonly largura: number
  readonly altura: number
  readonly visao: EstadoDaAbertura
}) {
  const { paleta, icones } = tema
  const dica = dicaDoModo(visao.modo)
  return (
    <box
      width={largura}
      height={altura}
      backgroundColor={paleta.fundoPrincipal}
      flexDirection="column"
      justifyContent="center"
      alignItems="center"
    >
      <box
        width={Math.min(76, Math.max(24, largura - 4))}
        border
        borderStyle={tema.estiloDeBorda}
        borderColor={paleta.bordaFoco}
        backgroundColor={paleta.fundoSuperficie}
        paddingLeft={1}
        paddingRight={1}
        paddingTop={1}
        paddingBottom={1}
        flexDirection="column"
      >
        <text fg={paleta.melBrilho} selectable={false}>
          <strong>
            {icones.marca} {visao.titulo}
          </strong>
        </text>
        <text fg={paleta.textoPrincipal} selectable={false}>
          {visao.linhas.join('\n')}
        </text>
        {visao.prompt.length > 0 ? (
          <text fg={paleta.textoSecundario} selectable={false}>
            {visao.prompt}
          </text>
        ) : null}
        {visao.modo === 'linha' ? (
          <text fg={paleta.mel} selectable={false}>
            {icones.prompt} {visao.campo}_
          </text>
        ) : null}
        {dica.length > 0 ? (
          <text fg={paleta.textoSuave} selectable={false}>
            {dica}
          </text>
        ) : null}
      </box>
    </box>
  )
}
