import type { ResumoDeEstadoDoProvedor, ResumoDeUsoPorProvedor } from '@hivecode/core'
import type { AlteracaoVisualDeArquivo } from '@tui/diff/gerarDiffDeArquivo'

export type LinhaDoPainel = {
  readonly id: string
  readonly texto: string
  readonly destaque?: boolean
}

function formatarSituacao(item: ResumoDeEstadoDoProvedor): string {
  if (!item.ligado) {
    return 'desligado'
  }
  switch (item.estado.situacao) {
    case 'disponivel':
      return 'ativo'
    case 'em_espera':
      return `espera ${item.estado.resetEmUtc.slice(11, 16)}Z`
    case 'inoperante':
      return 'inoperante'
    case 'esgotado':
      return 'esgotado'
  }
}

export function montarLinhasDeProvedores(
  provedores: readonly ResumoDeEstadoDoProvedor[],
  provedorAtivo: string,
): readonly LinhaDoPainel[] {
  if (provedores.length === 0) {
    return [{ id: 'prov-vazio', texto: 'Nenhum provedor.' }]
  }
  return provedores.map((item) => ({
    id: `prov-${item.provedorId}`,
    texto: `${item.provedorId} · ${formatarSituacao(item)}`,
    destaque: item.provedorId === provedorAtivo && item.ligado,
  }))
}

export function montarLinhasDeUso(
  usos: readonly ResumoDeUsoPorProvedor[],
): readonly LinhaDoPainel[] {
  if (usos.length === 0) {
    return [{ id: 'uso-vazio', texto: 'Sem uso nesta sessão.' }]
  }
  return usos.map((item) => ({
    id: `uso-${item.provedorId}`,
    texto: `${item.provedorId} · ${item.sucesso} ok · ${item.tokensDeEntrada}+${item.tokensDeSaida} tok`,
  }))
}

export function montarLinhasDeArquivos(
  arquivos: readonly AlteracaoVisualDeArquivo[],
): readonly LinhaDoPainel[] {
  if (arquivos.length === 0) {
    return [{ id: 'arq-vazio', texto: 'Nenhum arquivo editado.' }]
  }
  return arquivos.slice(-8).map((item, indice) => ({
    id: `arq-${indice}-${item.caminho}`,
    texto: `${item.criado ? '+' : '~'} ${item.caminho} (+${item.linhasAdicionadas}/-${item.linhasRemovidas})`,
  }))
}
