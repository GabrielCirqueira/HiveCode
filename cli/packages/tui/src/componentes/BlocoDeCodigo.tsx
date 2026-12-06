import {
  destacarBlocoDeCodigo,
  type LinhaDeCodigoDestacada,
  type TipoDeTokenDeCodigo,
} from '@tui/markdown/destacarCodigo'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'
import { useState } from 'react'

const LIMITE_DE_LINHAS_RECOLHIDO = 40

export type PropriedadesDoBlocoDeCodigo = {
  readonly linguagem: string
  readonly conteudo: string
  readonly tema: TemaDoHivecode
  readonly aoCopiar?: (texto: string) => void
}

function obterCorDoToken(tipo: TipoDeTokenDeCodigo, tema: TemaDoHivecode): string {
  const { paleta } = tema
  switch (tipo) {
    case 'palavra_chave':
      return paleta.melBrilho
    case 'string':
      return paleta.sucesso
    case 'numero':
      return paleta.aviso
    case 'comentario':
      return paleta.textoSuave
    case 'tipo':
      return paleta.mel
    case 'padrao':
      return paleta.textoPrincipal
  }
}

function LinhaDeCodigo({
  linha,
  larguraNumero,
  mostrarNumero,
  tema,
}: {
  readonly linha: LinhaDeCodigoDestacada
  readonly larguraNumero: number
  readonly mostrarNumero: boolean
  readonly tema: TemaDoHivecode
}) {
  const prefixo = mostrarNumero ? `${String(linha.numero).padStart(larguraNumero)} ` : ''
  return (
    <text fg={tema.paleta.textoPrincipal}>
      {mostrarNumero ? <span fg={tema.paleta.textoSuave}>{prefixo}</span> : null}
      {linha.tokens.map((token) => (
        <span key={token.id} fg={obterCorDoToken(token.tipo, tema)}>
          {token.texto}
        </span>
      ))}
    </text>
  )
}

export function BlocoDeCodigo({
  linguagem,
  conteudo,
  tema,
  aoCopiar,
}: PropriedadesDoBlocoDeCodigo) {
  const [expandido, definirExpandido] = useState(false)
  const linhas = destacarBlocoDeCodigo(conteudo, linguagem)
  const podeRecolher = linhas.length > LIMITE_DE_LINHAS_RECOLHIDO
  const visiveis = podeRecolher && !expandido ? linhas.slice(0, LIMITE_DE_LINHAS_RECOLHIDO) : linhas
  const ocultas = linhas.length - visiveis.length
  const larguraNumero = String(linhas.length).length
  const mostrarNumero = linhas.length > 1
  const rotulo = linguagem.length > 0 ? linguagem : 'texto'

  return (
    <box
      flexDirection="column"
      border
      borderStyle={tema.estiloDeBorda}
      borderColor={tema.paleta.borda}
      backgroundColor={tema.paleta.fundoElevado}
      paddingLeft={1}
      paddingRight={1}
      marginTop={1}
      marginBottom={1}
    >
      <box flexDirection="row" justifyContent="space-between">
        <text fg={tema.paleta.mel} selectable={false}>
          <strong>
            {rotulo} {tema.icones.separador} {linhas.length}{' '}
            {linhas.length === 1 ? 'linha' : 'linhas'}
          </strong>
        </text>
        {aoCopiar ? (
          <box {...{ onMouseDown: () => aoCopiar(conteudo) }}>
            <text fg={tema.paleta.melBrilho} selectable={false}>
              [copiar]
            </text>
          </box>
        ) : null}
      </box>
      {visiveis.map((linha) => (
        <LinhaDeCodigo
          key={linha.id}
          linha={linha}
          larguraNumero={larguraNumero}
          mostrarNumero={mostrarNumero}
          tema={tema}
        />
      ))}
      {podeRecolher ? (
        <box {...{ onMouseDown: () => definirExpandido((atual) => !atual) }}>
          <text fg={tema.paleta.textoSecundario}>
            {expandido ? '[recolher bloco]' : `… ${ocultas} linhas [expandir]`}
          </text>
        </box>
      ) : null}
    </box>
  )
}
