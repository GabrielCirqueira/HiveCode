import { criarEstiloVisualDeDiff } from '@tui/diff/criarEstiloDeSintaxeDoTema'
import type { AlteracaoVisualDeArquivo, ModoDeDiff } from '@tui/diff/gerarDiffDeArquivo'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'
import { useMemo } from 'react'

export type PropriedadesDoVisualizadorDeDiff = {
  readonly alteracao: AlteracaoVisualDeArquivo
  readonly modo: ModoDeDiff
  readonly larguraDisponivel: number
  readonly tema: TemaDoHivecode
}

const LARGURA_MINIMA_LADO_A_LADO = 80

export function VisualizadorDeDiff({
  alteracao,
  modo,
  larguraDisponivel,
  tema,
}: PropriedadesDoVisualizadorDeDiff) {
  const estilo = useMemo(() => criarEstiloVisualDeDiff(tema), [tema])
  const modoEfetivo: 'unified' | 'split' =
    modo === 'lado_a_lado' && larguraDisponivel >= LARGURA_MINIMA_LADO_A_LADO ? 'split' : 'unified'
  const rotuloModo = modoEfetivo === 'split' ? 'lado a lado' : 'unificado'
  const acao = alteracao.criado ? 'criado' : 'editado'
  const { paleta, icones } = tema

  return (
    <box
      flexDirection="column"
      border
      borderStyle={tema.estiloDeBorda}
      borderColor={paleta.borda}
      backgroundColor={paleta.fundoSuperficie}
      paddingLeft={1}
      paddingRight={1}
      marginBottom={1}
    >
      <box flexDirection="row" justifyContent="space-between">
        <text fg={paleta.melBrilho}>
          <strong>
            {icones.ferramenta} {alteracao.caminho} ({acao})
          </strong>
        </text>
        <text fg={paleta.textoSecundario}>
          <span fg={paleta.sucesso}>+{alteracao.linhasAdicionadas}</span>{' '}
          <span fg={paleta.erro}>-{alteracao.linhasRemovidas}</span> {icones.separador} {rotuloModo}
        </text>
      </box>
      <diff
        diff={alteracao.patchUnificado}
        view={modoEfetivo}
        showLineNumbers
        syntaxStyle={estilo.syntaxStyle}
        {...(alteracao.filetype !== undefined ? { filetype: alteracao.filetype } : {})}
        addedBg={estilo.addedBg}
        removedBg={estilo.removedBg}
        contextBg={estilo.contextBg}
        addedSignColor={estilo.addedSignColor}
        removedSignColor={estilo.removedSignColor}
        lineNumberFg={estilo.lineNumberFg}
        lineNumberBg={estilo.lineNumberBg}
      />
    </box>
  )
}
