import {
  criarEstadoInicialDaInterface,
  type EstadoDaInterface,
  type OpcoesIniciaisDaInterface,
} from '@tui/estado/EstadoDaInterface'
import type { NomeDoTema } from '@tui/temas/TemaDoHivecode'

export type EstadosPorAba = Readonly<Record<string, EstadoDaInterface>>

export function criarEstadoInicialPorAba(
  parametros: OpcoesIniciaisDaInterface,
  titulo: string,
  tema?: NomeDoTema,
): EstadoDaInterface {
  return criarEstadoInicialDaInterface({
    ...parametros,
    tituloInicialDaSessao: titulo,
    ...(tema !== undefined ? { nomeDoTemaInicial: tema } : {}),
  })
}

export function removerEstadoDaAba(estados: EstadosPorAba, id: string): EstadosPorAba {
  const { [id]: _removida, ...restantes } = estados
  return restantes
}
