import {
  type AlteracaoVisualDeArquivo,
  resumirArquivosAlterados,
} from '@tui/diff/gerarDiffDeArquivo'
import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'

export type PropriedadesDoResumoDeEdicoes = {
  readonly alteracoes: readonly AlteracaoVisualDeArquivo[]
  readonly tema: TemaDoHivecode
  readonly statusDaVerificacao?: { readonly passou: boolean; readonly resumo: string }
  readonly aoSelecionarArquivo?: (caminho: string) => void
}

export function ResumoDeEdicoes({
  alteracoes,
  tema,
  statusDaVerificacao,
  aoSelecionarArquivo,
}: PropriedadesDoResumoDeEdicoes) {
  if (alteracoes.length === 0) {
    return null
  }
  const resumo = resumirArquivosAlterados(alteracoes)
  const { paleta, icones } = tema
  const plural = resumo.totalDeArquivos === 1 ? 'arquivo alterado' : 'arquivos alterados'

  return (
    <box
      flexDirection="column"
      border
      borderStyle={tema.estiloDeBorda}
      borderColor={paleta.mel}
      backgroundColor={paleta.fundoSuperficie}
      paddingLeft={1}
      paddingRight={1}
      marginBottom={1}
    >
      <text fg={paleta.melBrilho}>
        <strong>
          {icones.marca} {resumo.totalDeArquivos} {plural} {icones.separador}{' '}
          <span fg={paleta.sucesso}>+{resumo.totalAdicionadas}</span>{' '}
          <span fg={paleta.erro}>-{resumo.totalRemovidas}</span>
        </strong>
      </text>
      {resumo.arquivos.map((arquivo) => (
        <box
          key={arquivo.caminho}
          {...(aoSelecionarArquivo
            ? { onMouseDown: () => aoSelecionarArquivo(arquivo.caminho) }
            : {})}
        >
          <text fg={paleta.textoSecundario}>
            {icones.separador} {arquivo.caminho}{' '}
            <span fg={paleta.sucesso}>+{arquivo.adicionadas}</span>{' '}
            <span fg={paleta.erro}>-{arquivo.removidas}</span>
          </text>
        </box>
      ))}
      {statusDaVerificacao ? (
        <text fg={statusDaVerificacao.passou ? paleta.sucesso : paleta.erro}>
          {statusDaVerificacao.passou ? icones.sucesso : icones.erro} {statusDaVerificacao.resumo}
        </text>
      ) : null}
    </box>
  )
}
