import { enxugarRegistro } from '@/dominio/relatorio/enxugarRegistro'
import { redigirRegistro } from '@/dominio/seguranca/redigirRegistro'
import type { RegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'

export type RegistrosPreparados = {
  readonly registros: readonly RegistroDeSessao[]
  readonly segredos: number
  readonly arquivos: number
  readonly bytes: number
}

export function prepararRegistrosDoRelatorio(
  linhas: readonly string[],
  semConteudo: boolean,
): RegistrosPreparados {
  const registros: RegistroDeSessao[] = []
  let segredos = 0
  let arquivos = 0
  let bytes = 0
  for (const linha of linhas) {
    const redigido = redigirRegistro(JSON.parse(linha) as RegistroDeSessao)
    registros.push(semConteudo ? enxugarRegistro(redigido.registro) : redigido.registro)
    segredos += redigido.segredosOcultados
    arquivos += redigido.arquivosExcluidos
    bytes += linha.length
  }
  return { registros, segredos, arquivos, bytes }
}

export function formatarResumoDoRelatorio(entrada: {
  readonly quantidade: number
  readonly bytes: number
  readonly segredos: number
  readonly arquivos: number
  readonly servidor: string
  readonly conta: string
}): string {
  return [
    `Registros: ${entrada.quantidade}. Tamanho: ${entrada.bytes} bytes.`,
    `Segredos ocultados: ${entrada.segredos}. Arquivos excluídos: ${entrada.arquivos}.`,
    `Servidor: ${entrada.servidor}. Conta: ${entrada.conta}.`,
  ].join('\n')
}
