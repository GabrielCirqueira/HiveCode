import { executarComandoCli } from '@executavel/comandos/executarComandoCli'
import { ErroDoHivecode } from '@hivecode/core'

function formatarErroFatal(erro: unknown): string {
  if (erro instanceof ErroDoHivecode) {
    return `${erro.message}\n`
  }
  if (erro instanceof Error && erro.message.trim().length > 0) {
    return `${erro.message}\nSe o problema persistir, rode hivecode doctor e consulte os logs com hivecode logs.\n`
  }
  return 'Erro inesperado ao executar o Hivecode. Rode hivecode doctor e hivecode logs para diagnosticar.\n'
}

async function iniciar(): Promise<void> {
  const resultado = await executarComandoCli(process.argv.slice(2))
  if (resultado.saida.length > 0) {
    process.stdout.write(resultado.saida)
  }
  if (resultado.codigoDeSaida !== 0) {
    process.exitCode = resultado.codigoDeSaida
  }
}

iniciar().catch((erro: unknown) => {
  process.stderr.write(formatarErroFatal(erro))
  process.exitCode = 1
})
