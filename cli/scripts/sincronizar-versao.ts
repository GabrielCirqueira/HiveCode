import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const raiz = join(import.meta.dir, '..')
const versaoArg = process.argv[2]
const pacotes = [
  join(raiz, 'package.json'),
  ...readdirSync(join(raiz, 'packages')).map((pasta) =>
    join(raiz, 'packages', pasta, 'package.json'),
  ),
]

function lerVersaoAtual(): string {
  const caminho = pacotes[0]
  if (!caminho) {
    throw new Error('package.json raiz não encontrado')
  }
  const pacote = JSON.parse(readFileSync(caminho, 'utf8')) as { version: string }
  return pacote.version
}

function escreverVersaoNosPacotes(versao: string): void {
  for (const caminho of pacotes) {
    const pacote = JSON.parse(readFileSync(caminho, 'utf8')) as { version: string }
    pacote.version = versao
    writeFileSync(caminho, `${JSON.stringify(pacote, null, 2)}\n`, 'utf8')
  }
}

function escreverVersaoNoNucleo(versao: string): void {
  const caminho = join(raiz, 'packages/core/src/index.ts')
  const fonte = readFileSync(caminho, 'utf8')
  const atualizada = fonte.replace(
    /export const VERSAO_DO_HIVECODE = '[^']*'/,
    `export const VERSAO_DO_HIVECODE = '${versao}'`,
  )
  if (atualizada === fonte) {
    throw new Error('Não foi possível atualizar VERSAO_DO_HIVECODE')
  }
  writeFileSync(caminho, atualizada, 'utf8')
}

const versao = versaoArg?.replace(/^hivecode-v/, '') ?? lerVersaoAtual()
if (!/^\d+\.\d+\.\d+$/.test(versao)) {
  throw new Error(`Versão inválida: ${versao}`)
}
escreverVersaoNosPacotes(versao)
escreverVersaoNoNucleo(versao)
process.stdout.write(`${versao}\n`)
