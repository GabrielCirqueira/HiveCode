import type { AcaoDeAtalho } from '@tui/atalhos/MapaDeAtalhos'
import type { ItemDaPaleta } from '@tui/paleta/itensDaPaleta'

export type DependenciasDasAcoes = {
  readonly enviarComando: (texto: string) => void
  readonly preencherEntrada: (texto: string) => void
  readonly alternarTema: () => void
  readonly alternarModoDeDiff: () => void
  readonly alternarPainel: () => void
  readonly alternarDetalhes: () => void
  readonly alternarTodosDetalhes: () => void
  readonly copiarSelecao: () => void
  readonly interromper: () => void
  readonly interromperOuSair: () => void
  readonly encerrar: () => void
  readonly rolar: (delta: number) => void
  readonly abrirPaleta: () => void
  readonly abrirSessoes: () => void
  readonly abrirAjuda: () => void
  readonly criarAba: () => void
  readonly fecharAba: () => void
  readonly abaSeguinte: () => void
  readonly abaAnterior: () => void
}

const PASSO_DE_ROLAGEM_DA_PAGINA = 6

export function criarAcoesDeAtalho(
  deps: DependenciasDasAcoes,
): Readonly<Record<AcaoDeAtalho, () => void>> {
  return {
    nova_sessao: () => deps.enviarComando('/nova'),
    criar_aba: deps.criarAba,
    fechar_aba: deps.fecharAba,
    aba_seguinte: deps.abaSeguinte,
    aba_anterior: deps.abaAnterior,
    trocar_modelo: () => deps.preencherEntrada('/modelo '),
    abrir_paleta: deps.abrirPaleta,
    abrir_sessoes: deps.abrirSessoes,
    abrir_ajuda: deps.abrirAjuda,
    rolar_cima: () => deps.rolar(-PASSO_DE_ROLAGEM_DA_PAGINA),
    rolar_baixo: () => deps.rolar(PASSO_DE_ROLAGEM_DA_PAGINA),
    interromper: deps.interromper,
    interromper_ou_sair: deps.interromperOuSair,
    alternar_tema: deps.alternarTema,
    alternar_diff: deps.alternarModoDeDiff,
    alternar_painel: deps.alternarPainel,
    alternar_detalhes: deps.alternarDetalhes,
    alternar_todos_detalhes: deps.alternarTodosDetalhes,
    copiar_selecao: deps.copiarSelecao,
    encerrar: deps.encerrar,
  }
}

export function executarItemDaPaleta(
  item: ItemDaPaleta,
  acoes: Readonly<Record<AcaoDeAtalho, () => void>>,
  deps: Pick<DependenciasDasAcoes, 'enviarComando' | 'preencherEntrada'>,
): void {
  if (item.origem === 'acao') {
    acoes[item.acao]()
    return
  }
  if (item.precisaDeArgumento) {
    deps.preencherEntrada(`/${item.comando} `)
    return
  }
  deps.enviarComando(`/${item.comando}`)
}
