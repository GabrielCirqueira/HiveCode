import type { PedidoDeAprovacao } from '@hivecode/core'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDoDialogoDeAprovacao = {
  readonly pedido: PedidoDeAprovacao
  readonly tema: TemaDoHivecode
  readonly largura?: number
}

const MAXIMO_LINHAS_DETALHE = 3

function obterRotuloDeEscopo(pedido: PedidoDeAprovacao): string {
  const alvoCurto = pedido.alvo.length > 36 ? `${pedido.alvo.slice(0, 35)}…` : pedido.alvo
  if (pedido.acao === 'executarComando') {
    return `este comando: ${alvoCurto}`
  }
  return `este caminho: ${alvoCurto}`
}

type LinhaDeDetalhe = {
  readonly id: string
  readonly texto: string
}

function extrairLinhasDeDetalhe(pedido: PedidoDeAprovacao): readonly LinhaDeDetalhe[] {
  const detalhe = pedido.detalhe.trim()
  const alvo = pedido.alvo.trim()
  if (detalhe.length === 0 || detalhe === alvo) {
    return []
  }
  if (
    alvo.length > 0 &&
    !detalhe.includes('\n') &&
    detalhe.includes(alvo) &&
    !detalhe.includes('[AVISO:')
  ) {
    return []
  }
  const contadores = new Map<string, number>()
  return detalhe
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.length > 0)
    .slice(0, MAXIMO_LINHAS_DETALHE)
    .map((texto) => {
      const ocorrencia = (contadores.get(texto) ?? 0) + 1
      contadores.set(texto, ocorrencia)
      return { id: `${ocorrencia}:${texto}`, texto }
    })
}

function montarTextoDeOpcoes(pedido: PedidoDeAprovacao): string {
  const sensivel = pedido.detalhe.includes('[AVISO:')
  if (pedido.acao === 'continuarPassos') {
    return '[s] Continuar (+10 passos)  ·  [n]/Esc Encerrar'
  }
  if (sensivel) {
    return '[s] Permitir uma vez  ·  [n]/Esc Negar (comando sensível não permite "sempre")'
  }
  const escopo = obterRotuloDeEscopo(pedido)
  return `[s] Permitir uma vez  ·  [a] Permitir sempre (${escopo})  ·  [n]/Esc Negar`
}

function contarLinhasQuebradas(texto: string, larguraInterna: number): number {
  return Math.max(1, Math.ceil(texto.length / Math.max(16, larguraInterna)))
}

export function calcularAlturaDoDialogoDeAprovacao(
  pedido: PedidoDeAprovacao,
  larguraDisponivel: number,
): number {
  const larguraInterna = Math.max(20, larguraDisponivel - 4)
  const titulo =
    pedido.acao === 'continuarPassos'
      ? '⚠ LIMITE DE PASSOS'
      : `⚠ APROVAÇÃO NECESSÁRIA (${pedido.acao})`
  const linhasDetalhe = extrairLinhasDeDetalhe(pedido)
  const opcoes = montarTextoDeOpcoes(pedido)
  let linhas =
    contarLinhasQuebradas(titulo, larguraInterna) +
    contarLinhasQuebradas(`Alvo: ${pedido.alvo}`, larguraInterna) +
    contarLinhasQuebradas(opcoes, larguraInterna)
  for (const linha of linhasDetalhe) {
    linhas += contarLinhasQuebradas(linha.texto, larguraInterna)
  }
  return Math.min(12, linhas + 2)
}

function corDaLinhaDeDetalhe(linha: string, sensivel: boolean, tema: TemaDoHivecode): string {
  const { paleta } = tema
  if (sensivel || linha.startsWith('- ') || linha.startsWith('− ')) {
    return paleta.erro
  }
  if (linha.startsWith('+ ')) {
    return paleta.sucesso
  }
  return paleta.textoSecundario
}

export function DialogoDeAprovacao({
  pedido,
  tema,
  largura = 80,
}: PropriedadesDoDialogoDeAprovacao) {
  const { paleta, icones } = tema
  const sensivel = pedido.detalhe.includes('[AVISO:')
  const continuacao = pedido.acao === 'continuarPassos'
  const linhasDetalhe = extrairLinhasDeDetalhe(pedido)
  const opcoesTexto = montarTextoDeOpcoes(pedido)
  const altura = calcularAlturaDoDialogoDeAprovacao(pedido, largura)

  return (
    <box
      flexDirection="column"
      flexShrink={0}
      height={altura}
      border
      borderStyle={tema.estiloDeBorda}
      borderColor={sensivel ? paleta.erro : paleta.destaqueSecundario}
      backgroundColor={paleta.fundoSuperficie}
      paddingLeft={1}
      paddingRight={1}
    >
      <text fg={sensivel ? paleta.erro : paleta.destaqueSecundario} selectable={false}>
        <strong>
          {icones.aviso}{' '}
          {continuacao ? 'LIMITE DE PASSOS' : `APROVAÇÃO NECESSÁRIA (${pedido.acao})`}
        </strong>
      </text>
      <text fg={paleta.textoPrincipal} selectable={false}>
        Alvo: {pedido.alvo}
      </text>
      {linhasDetalhe.map((linha) => (
        <text
          key={linha.id}
          fg={corDaLinhaDeDetalhe(linha.texto, sensivel, tema)}
          selectable={false}
        >
          {linha.texto}
        </text>
      ))}
      <text fg={paleta.mel} selectable={false}>
        {opcoesTexto}
      </text>
    </box>
  )
}
