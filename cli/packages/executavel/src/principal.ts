import { executarComandoCli } from '@executavel/comandos/executarComandoCli'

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
  const mensagem = erro instanceof Error ? erro.message : 'erro inesperado ao executar o Hivecode'
  process.stderr.write(`Erro: ${mensagem}\n`)
  process.exitCode = 1
})
