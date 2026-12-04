import type {
  AcaoDeComandoDeBarra,
  ComandoDeBarra,
  ContextoDeComandoDeBarra,
} from '@/dominio/comandos/ComandoDeBarra'

export const comandoUso: ComandoDeBarra = {
  nome: 'uso',
  descricao: 'Mostra o uso registrado por provedor.',
  uso: '/uso',
  async executar(
    _argumentos: string,
    contexto: ContextoDeComandoDeBarra,
  ): Promise<AcaoDeComandoDeBarra> {
    const resumos = contexto.resumirUso()
    if (resumos.length === 0) {
      return { tipo: 'mensagem', texto: 'Nenhum uso registrado ainda.' }
    }
    const linhas = resumos.map(
      (item) =>
        `- ${item.provedorId}: ${item.totalDeRequisicoes} req (${item.sucesso} ok, ${item.limite} limite, ${item.chaveInvalida} chave inválida, ${item.erro} erro) | tokens: ${item.tokensDeEntrada} in / ${item.tokensDeSaida} out`,
    )
    return {
      tipo: 'mensagem',
      texto: `Uso por provedor:\n${linhas.join('\n')}`,
    }
  },
}
