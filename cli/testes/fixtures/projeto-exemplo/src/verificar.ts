import { criarSaudacao } from './saudacao'
import { formatarTotal, somar } from './soma'

function afirmar(condicao: boolean, mensagem: string): void {
  if (!condicao) {
    throw new Error(mensagem)
  }
}

afirmar(somar(2, 3) === 5, 'somar(2, 3) deve retornar 5')
afirmar(formatarTotal(10) === 'Total: 10', 'formatarTotal(10) deve formatar corretamente')
afirmar(criarSaudacao('Hive') === 'Olá, Hive!', 'criarSaudacao deve cumprimentar o nome')
process.stdout.write('Verificacao do projeto-exemplo concluida com sucesso.\n')
