import type { PedidoDeAprovacao } from '@hivecode/core'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDoDialogoDeAprovacao = {
  readonly pedido: PedidoDeAprovacao
  readonly tema: TemaDoHivecode
}

function obterRotuloDeEscopo(pedido: PedidoDeAprovacao): string {
  const alvoCurto = pedido.alvo.length > 36 ? `${pedido.alvo.slice(0, 35)}…` : pedido.alvo
  if (pedido.acao === 'executarComando') {
    return `este comando: ${alvoCurto}`
  }
  return `este caminho: ${alvoCurto}`
}

function extrairDetalheAdicional(pedido: PedidoDeAprovacao): string | undefined {
  const detalhe = pedido.detalhe.trim()
  const alvo = pedido.alvo.trim()
  if (detalhe.length === 0 || detalhe === alvo) {
    return undefined
  }
  if (alvo.length > 0 && detalhe.includes(alvo) && !detalhe.includes('[AVISO:')) {
    return undefined
  }
  return detalhe
}

export function DialogoDeAprovacao({ pedido, tema }: PropriedadesDoDialogoDeAprovacao) {
  const { paleta, icones } = tema
  const sensivel = pedido.detalhe.includes('[AVISO:')
  const continuacao = pedido.acao === 'continuarPassos'
  const detalheExtra = extrairDetalheAdicional(pedido)
  const escopo = obterRotuloDeEscopo(pedido)
  const opcoesTexto = continuacao
    ? '[s] Continuar (+10 passos)  ·  [n]/Esc Encerrar'
    : sensivel
      ? '[s] Permitir uma vez  ·  [n]/Esc Negar (comando sensível não permite "sempre")'
      : `[s] Permitir uma vez  ·  [a] Permitir sempre (${escopo})  ·  [n]/Esc Negar`

  return (
    <box
      flexDirection="column"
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
      {detalheExtra ? (
        <text fg={sensivel ? paleta.erro : paleta.textoSecundario} selectable={false}>
          {detalheExtra}
        </text>
      ) : null}
      <text fg={paleta.mel} selectable={false}>
        {opcoesTexto}
      </text>
    </box>
  )
}
