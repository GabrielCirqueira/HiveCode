import { lstatSync, realpathSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { ArquivoForaDoProjeto } from '../../../dominio/erros/ArquivoForaDoProjeto'

function contemSegmentoDeSubida(caminho: string): boolean {
  return caminho.replaceAll('\\', '/').split('/').includes('..')
}

function estaForaDaRaiz(relativo: string): boolean {
  return relativo === '..' || relativo.startsWith(`..${sep}`) || isAbsolute(relativo)
}

function ehErroArquivoAusente(erro: unknown): boolean {
  return (
    erro !== null &&
    typeof erro === 'object' &&
    'code' in erro &&
    (erro as { code?: unknown }).code === 'ENOENT'
  )
}

function garantirSemLinkSimbolico(
  raizReal: string,
  relativo: string,
  caminhoOriginal: string,
): void {
  if (relativo.length === 0 || relativo === '.') {
    return
  }
  const segmentos = relativo.split(sep).filter((parte) => parte.length > 0 && parte !== '.')
  let atual = raizReal
  for (const segmento of segmentos) {
    atual = join(atual, segmento)
    try {
      const estatistica = lstatSync(atual)
      if (estatistica.isSymbolicLink()) {
        throw ArquivoForaDoProjeto.noCaminho(caminhoOriginal)
      }
    } catch (erro) {
      if (ehErroArquivoAusente(erro)) {
        return
      }
      throw erro
    }
  }
}

export function resolverCaminhoSeguro(raizDoProjeto: string, caminhoInformado: string): string {
  if (caminhoInformado.includes('\0') || contemSegmentoDeSubida(caminhoInformado)) {
    throw ArquivoForaDoProjeto.noCaminho(caminhoInformado)
  }
  const raizReal = realpathSync(resolve(raizDoProjeto))
  const destino = isAbsolute(caminhoInformado)
    ? resolve(caminhoInformado)
    : resolve(raizReal, caminhoInformado)
  const relativo = relative(raizReal, destino)
  if (estaForaDaRaiz(relativo)) {
    throw ArquivoForaDoProjeto.noCaminho(caminhoInformado)
  }
  garantirSemLinkSimbolico(raizReal, relativo, caminhoInformado)
  return destino
}
