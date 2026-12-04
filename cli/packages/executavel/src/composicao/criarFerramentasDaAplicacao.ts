import {
  type BarramentoDeEventos,
  type ExecutorDeComandos,
  FerramentaBuscarArquivos,
  FerramentaBuscarTexto,
  FerramentaEditarArquivo,
  FerramentaEscreverArquivo,
  FerramentaExecutarComando,
  FerramentaLerArquivo,
  FerramentaListarArquivos,
  type HistoricoDeAlteracoes,
  RastreadorDeArquivosLidos,
  RegistroDeFerramentas,
  type ResolvedorDeChaves,
  type SistemaDeArquivos,
} from '@hivecode/core'

export type DependenciasDasFerramentas = {
  readonly sistemaDeArquivos: SistemaDeArquivos
  readonly executorDeComandos: ExecutorDeComandos
  readonly resolvedorDeChaves: ResolvedorDeChaves
  readonly historicoDeAlteracoes: HistoricoDeAlteracoes
  readonly barramentoDeEventos?: BarramentoDeEventos
  readonly obterSessaoAtualId: () => string
}

export function criarFerramentasDaAplicacao(
  dependencias: DependenciasDasFerramentas,
): RegistroDeFerramentas {
  const { sistemaDeArquivos, executorDeComandos, resolvedorDeChaves, historicoDeAlteracoes } =
    dependencias
  const rastreador = new RastreadorDeArquivosLidos()
  return new RegistroDeFerramentas()
    .registrar(
      new FerramentaLerArquivo({
        sistemaDeArquivos,
        resolvedorDeChaves,
        aoLerArquivo: (caminho) => rastreador.registrarLeitura(caminho),
      }),
    )
    .registrar(new FerramentaListarArquivos({ sistemaDeArquivos }))
    .registrar(new FerramentaBuscarTexto({ sistemaDeArquivos, resolvedorDeChaves }))
    .registrar(new FerramentaBuscarArquivos({ sistemaDeArquivos }))
    .registrar(
      new FerramentaEditarArquivo({
        sistemaDeArquivos,
        foiLidoNaSessao: (caminho) => rastreador.foiLido(caminho),
        aoAntesDeAlterar: (caminho, anterior) => {
          historicoDeAlteracoes.registrar(dependencias.obterSessaoAtualId(), caminho, {
            existia: true,
            conteudo: anterior,
          })
        },
        aoAlterarArquivo: (alteracao) => {
          dependencias.barramentoDeEventos?.emitir({ tipo: 'ArquivoAlterado', ...alteracao })
        },
      }),
    )
    .registrar(
      new FerramentaEscreverArquivo({
        sistemaDeArquivos,
        aoAntesDeAlterar: (caminho, estadoAnterior) => {
          historicoDeAlteracoes.registrar(
            dependencias.obterSessaoAtualId(),
            caminho,
            estadoAnterior,
          )
        },
        aoEscreverArquivo: (caminho) => rastreador.registrarLeitura(caminho),
        aoAlterarArquivo: (alteracao) => {
          dependencias.barramentoDeEventos?.emitir({ tipo: 'ArquivoAlterado', ...alteracao })
        },
      }),
    )
    .registrar(new FerramentaExecutarComando({ executorDeComandos, resolvedorDeChaves }))
}
