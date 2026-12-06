import { saidaDaOrigem } from '@executavel/comandos/origemDasPreferencias'
import { carregarConfiguracaoDeUsuario, salvarConfiguracaoDeUsuario } from '@hivecode/core'

export function executarConfig(
  argumentos: readonly string[],
  diretorioHome?: string,
): { readonly codigoDeSaida: number; readonly saida: string } {
  if (argumentos.includes('--origem')) {
    return { codigoDeSaida: 0, saida: saidaDaOrigem(diretorioHome) }
  }
  const atual = carregarConfiguracaoDeUsuario(diretorioHome)
  const chave = argumentos[0]
  const valor = argumentos[1]
  if (chave === 'sincronizarSessoes' && (valor === 'on' || valor === 'off')) {
    const salvo = salvarConfiguracaoDeUsuario({ sincronizarSessoes: valor === 'on' }, diretorioHome)
    return {
      codigoDeSaida: 0,
      saida: `sincronizarSessoes=${salvo.sincronizarSessoes ? 'on' : 'off'}\n`,
    }
  }
  const ligado = atual.sincronizarSessoes !== false
  return {
    codigoDeSaida: chave ? 1 : 0,
    saida: `sincronizarSessoes=${ligado ? 'on' : 'off'}\nUso: hivecode config sincronizarSessoes on|off\n`,
  }
}
