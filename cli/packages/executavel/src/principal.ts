import { VERSAO_DO_HIVECODE } from '@hivecode/core'
import { obterTituloDaInterface } from '@hivecode/tui'

const titulo = obterTituloDaInterface()
process.stdout.write(`${titulo} (${VERSAO_DO_HIVECODE})\n`)
