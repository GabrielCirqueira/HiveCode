import { formatarCombinacao } from '@tui/atalhos/combinacaoDeTecla'
import type { AcaoDeAtalho, MapaDeAtalhos } from '@tui/atalhos/MapaDeAtalhos'
import type { ComandoSugerivel } from '@tui/entrada/sugestoesDaEntrada'

export type ItemDaPaleta =
  | {
      readonly id: string
      readonly origem: 'comando'
      readonly rotulo: string
      readonly descricao: string
      readonly atalho: string
      readonly comando: string
      readonly precisaDeArgumento: boolean
    }
  | {
      readonly id: string
      readonly origem: 'acao'
      readonly rotulo: string
      readonly descricao: string
      readonly atalho: string
      readonly acao: AcaoDeAtalho
    }

const ACAO_DO_COMANDO: Readonly<Record<string, AcaoDeAtalho>> = {
  nova: 'nova_sessao',
  modelo: 'trocar_modelo',
  tema: 'alternar_tema',
  ajuda: 'abrir_ajuda',
}

const ACOES_EXCLUSIVAS_DA_TUI: readonly { readonly acao: AcaoDeAtalho; readonly rotulo: string }[] =
  [
    { acao: 'criar_aba', rotulo: 'Nova aba' },
    { acao: 'fechar_aba', rotulo: 'Fechar aba' },
    { acao: 'aba_seguinte', rotulo: 'Próxima aba' },
    { acao: 'aba_anterior', rotulo: 'Aba anterior' },
    { acao: 'abrir_ajuda', rotulo: 'Atalhos de teclado' },
    { acao: 'alternar_diff', rotulo: 'Alternar modo do diff' },
    { acao: 'alternar_painel', rotulo: 'Alternar painel lateral' },
    { acao: 'interromper', rotulo: 'Interromper resposta' },
  ]

function descreverAtalho(mapa: MapaDeAtalhos, acao: AcaoDeAtalho | undefined): string {
  const combinacao = acao ? mapa[acao][0] : undefined
  return combinacao ? formatarCombinacao(combinacao) : ''
}

function montarItemDeComando(comando: ComandoSugerivel, mapa: MapaDeAtalhos): ItemDaPaleta {
  return {
    id: `comando-${comando.nome}`,
    origem: 'comando',
    rotulo: `/${comando.nome}`,
    descricao: comando.descricao,
    atalho: descreverAtalho(mapa, ACAO_DO_COMANDO[comando.nome]),
    comando: comando.nome,
    precisaDeArgumento: /[[<]/.test(comando.uso),
  }
}

export function montarItensDaPaleta(
  comandos: readonly ComandoSugerivel[],
  mapa: MapaDeAtalhos,
  descricoes: Readonly<Record<AcaoDeAtalho, string>>,
): readonly ItemDaPaleta[] {
  const doComando = comandos
    .filter((comando) => comando.nome !== 'ajuda')
    .map((comando) => montarItemDeComando(comando, mapa))
  const daTui = ACOES_EXCLUSIVAS_DA_TUI.map(
    ({ acao, rotulo }): ItemDaPaleta => ({
      id: `acao-${acao}`,
      origem: 'acao',
      rotulo,
      descricao: descricoes[acao],
      atalho: descreverAtalho(mapa, acao),
      acao,
    }),
  )
  return [...doComando, ...daTui]
}

function pontuarItem(item: ItemDaPaleta, termos: readonly string[]): number {
  const rotulo = item.rotulo.toLowerCase()
  const descricao = item.descricao.toLowerCase()
  let pontos = 0
  for (const termo of termos) {
    if (rotulo.startsWith(termo) || rotulo.startsWith(`/${termo}`)) {
      pontos += 3
    } else if (rotulo.includes(termo)) {
      pontos += 2
    } else if (descricao.includes(termo)) {
      pontos += 1
    } else {
      return 0
    }
  }
  return pontos
}

export function filtrarItensDaPaleta(
  itens: readonly ItemDaPaleta[],
  consulta: string,
): readonly ItemDaPaleta[] {
  const termos = consulta
    .toLowerCase()
    .split(/\s+/)
    .filter((termo) => termo.length > 0)
  if (termos.length === 0) {
    return itens
  }
  return itens
    .map((item) => ({ item, pontos: pontuarItem(item, termos) }))
    .filter((entrada) => entrada.pontos > 0)
    .sort((a, b) => b.pontos - a.pontos)
    .map((entrada) => entrada.item)
}
