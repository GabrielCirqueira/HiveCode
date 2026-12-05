import type { LinhaDeAjudaDeAtalho } from '@tui/atalhos/mesclarMapaDeAtalhos'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDaTelaDeAjuda = {
  readonly atalhos: readonly LinhaDeAjudaDeAtalho[]
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
}

const LARGURA_MAXIMA = 72
const MARGEM = 4

const DICAS_DA_ENTRADA: readonly { readonly id: string; readonly texto: string }[] = [
  { id: 'enter', texto: 'Enter envia · Shift+Enter, Ctrl+J ou \\ + Enter quebram a linha' },
  { id: 'historico', texto: '↑ / ↓ navegam no histórico (na primeira/última linha)' },
  { id: 'sugestoes', texto: 'Tab ou Enter aceitam sugestões de @arquivo e /comando' },
  { id: 'esc', texto: 'Esc fecha sugestões, limpa a entrada ou interrompe a resposta' },
  { id: 'painel', texto: 'Ctrl+B painel · Ctrl+R sessões · Ctrl+O detalhes · Ctrl+G diff' },
  { id: 'copia', texto: 'Ctrl+C copia seleção/interrompe/limpa/2x sai · Ctrl+Shift+C copia' },
  { id: 'aprovacao', texto: 'Pedidos de permissão: [s] uma vez · [a] sempre · [n]/Esc negar' },
  { id: 'colar', texto: 'Textos grandes colados viram [colado #N] e são enviados por inteiro' },
]

export function TelaDeAjuda({ atalhos, tema, layout }: PropriedadesDaTelaDeAjuda) {
  const { paleta, icones } = tema
  const largura = Math.min(LARGURA_MAXIMA, layout.largura - MARGEM)
  const larguraDoAtalho = Math.max(...atalhos.map((item) => item.combinacoes.join(' / ').length))

  return (
    <box
      position="absolute"
      zIndex={10}
      top={1}
      left={Math.floor((layout.largura - largura) / 2)}
      width={largura}
      flexDirection="column"
      border
      borderStyle={tema.estiloDeBorda}
      borderColor={paleta.bordaFoco}
      backgroundColor={paleta.fundoSuperficie}
      paddingLeft={1}
      paddingRight={1}
    >
      <text fg={paleta.melBrilho}>
        <strong>
          {icones.marca} Atalhos de teclado {icones.separador} qualquer tecla fecha
        </strong>
      </text>
      {atalhos.map((item) => (
        <text key={item.acao} fg={paleta.textoPrincipal}>
          <span fg={paleta.mel}>{item.combinacoes.join(' / ').padEnd(larguraDoAtalho)}</span>
          {`  ${item.descricao}`}
        </text>
      ))}
      <text fg={paleta.melBrilho}>
        <strong>Entrada</strong>
      </text>
      {DICAS_DA_ENTRADA.map((dica) => (
        <text key={dica.id} fg={paleta.textoSecundario}>
          {dica.texto}
        </text>
      ))}
    </box>
  )
}
