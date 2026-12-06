import type { EstadoDaEntrada } from '@tui/entrada/EstadoDaEntrada'
import { montarLinhasVisiveisDaEntrada } from '@tui/entrada/janelaDaEntrada'
import type { LayoutDoTerminal } from '@tui/layout/calcularLayoutDoTerminal'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDaEntradaFixa = {
  readonly estado: EstadoDaEntrada
  readonly ocupado: boolean
  readonly aguardandoAprovacao?: boolean
  readonly tema: TemaDoHivecode
  readonly layout: LayoutDoTerminal
}

function obterPlaceholder(ocupado: boolean, aguardandoAprovacao: boolean): string {
  if (aguardandoAprovacao) {
    return 'Aguardando decisão acima (s/a/n ou Esc)'
  }
  return ocupado
    ? 'Aguardando resposta... (Esc interrompe)'
    : 'INPUT · Digite um pedido, @arquivo ou /comando (Shift+Enter quebra · Ctrl+K comandos)'
}

export function EntradaFixa({
  estado,
  ocupado,
  aguardandoAprovacao = false,
  tema,
  layout,
}: PropriedadesDaEntradaFixa) {
  const { paleta, icones } = tema
  const vazia = estado.texto.length === 0
  const linhas = montarLinhasVisiveisDaEntrada(
    estado.texto,
    estado.cursor,
    layout.linhasVisiveisDaEntrada,
  )

  return (
    <box
      flexDirection="column"
      flexShrink={0}
      height={layout.alturaEntrada}
      border
      borderStyle={tema.estiloDeBorda}
      borderColor={ocupado ? paleta.borda : paleta.bordaFoco}
      backgroundColor={paleta.fundoEntrada}
      paddingLeft={1}
      paddingRight={1}
    >
      {vazia ? (
        <text fg={paleta.textoSuave} selectable={false}>
          <span fg={paleta.melBrilho}>
            {aguardandoAprovacao ? icones.aviso : ocupado ? icones.carregando : icones.prompt}{' '}
          </span>
          {obterPlaceholder(ocupado, aguardandoAprovacao)}
        </text>
      ) : (
        linhas.map((linha, ordem) => (
          <text key={linha.id} fg={paleta.textoPrincipal} selectable={false}>
            <span fg={paleta.melBrilho}>{ordem === 0 ? `${icones.prompt} ` : '  '}</span>
            {linha.antes}
            {linha.sobCursor === undefined ? null : (
              <span fg={paleta.fundoEntrada} bg={paleta.melBrilho}>
                {linha.sobCursor}
              </span>
            )}
            {linha.depois}
          </text>
        ))
      )}
    </box>
  )
}
