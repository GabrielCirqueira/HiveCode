import type { PedidoDeAprovacao } from '@hivecode/core'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDoDialogoDeAprovacao = {
  readonly pedido: PedidoDeAprovacao
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
}

const LARGURA_MAXIMA = 72
const MARGEM = 4

const OPCOES: readonly { readonly tecla: string; readonly rotulo: string }[] = [
  { tecla: 's', rotulo: 'Permitir uma vez' },
  { tecla: 'a', rotulo: 'Permitir sempre' },
  { tecla: 'n', rotulo: 'Negar' },
]

export function DialogoDeAprovacao({ pedido, tema, layout }: PropriedadesDoDialogoDeAprovacao) {
  const { paleta, icones } = tema
  const largura = Math.min(LARGURA_MAXIMA, layout.largura - MARGEM)

  return (
    <box
      position="absolute"
      zIndex={20}
      top={Math.max(1, Math.floor(layout.altura / 4))}
      left={Math.floor((layout.largura - largura) / 2)}
      width={largura}
      flexDirection="column"
      border
      borderStyle={tema.estiloDeBorda}
      borderColor={paleta.destaqueSecundario}
      backgroundColor={paleta.fundoSuperficie}
      paddingLeft={1}
      paddingRight={1}
    >
      <text fg={paleta.destaqueSecundario}>
        <strong>{icones.aviso} APROVAÇÃO NECESSÁRIA</strong>
      </text>
      <text fg={paleta.textoPrincipal}>
        Ferramenta: <strong>{pedido.acao}</strong>
      </text>
      <text fg={paleta.textoSecundario}>Alvo: {pedido.alvo}</text>
      <text fg={paleta.textoPrincipal}>{pedido.detalhe}</text>
      {OPCOES.map((opcao) => (
        <text key={opcao.tecla} fg={paleta.mel}>
          [{opcao.tecla}] {opcao.rotulo}
        </text>
      ))}
      <text fg={paleta.textoSuave}>Esc também nega</text>
    </box>
  )
}
