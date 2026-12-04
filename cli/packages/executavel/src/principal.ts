import { executarComandoCli } from '@executavel/executarComandoCli'

const resultado = executarComandoCli(process.argv.slice(2))
process.stdout.write(resultado.saida)
if (resultado.codigoDeSaida !== 0) {
  process.exitCode = resultado.codigoDeSaida
}
