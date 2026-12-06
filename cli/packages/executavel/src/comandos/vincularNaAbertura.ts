import { executarLogin } from '@executavel/comandos/executarLogin'
import { perfilWebEfetivo } from '@executavel/comandos/urlPublicaDaWeb'
import { ArmazemDeCredenciaisEmArquivo } from '@hivecode/core'
import type { IoDeAbertura } from '@hivecode/tui'

async function credencialSalva(diretorioHome?: string) {
  try {
    return new ArmazemDeCredenciaisEmArquivo(diretorioHome).carregar(
      perfilWebEfetivo(diretorioHome),
    )
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : 'Credencial inválida.'
    return mensagem
  }
}

function linhasDaSaida(saida: string): readonly string[] {
  return saida
    .split('\n')
    .map((linha) => linha.trimEnd())
    .filter((linha) => linha.length > 0)
}

async function pedirToken(
  io: IoDeAbertura,
  diretorioHome: string | undefined,
  aviso: readonly string[],
): Promise<'ok' | 'sair'> {
  io.definirTitulo('Vincular conta')
  io.definirLinhas(aviso)
  const token = (await io.lerLinha('Cole o token de vinculação (HIVE-XXXX-XXXX)')).trim()
  if (token.length === 0) {
    io.definirLinhas(['O Hivecode só inicia com uma conta da web vinculada.'])
    await io.lerLinha('Enter para sair')
    return 'sair'
  }
  io.definirLinhas(['Conectando na web...'])
  const resultado = await executarLogin({
    token,
    ...(diretorioHome !== undefined ? { diretorioHome } : {}),
    lerLinha: async (pergunta) => ((await io.confirmar(pergunta)) ? 's' : 'n'),
  })
  const linhas = linhasDaSaida(resultado.saida)
  if (resultado.codigoDeSaida !== 0) {
    return await pedirToken(io, diretorioHome, linhas)
  }
  io.definirTitulo('Conta')
  io.definirLinhas(linhas)
  await io.lerLinha('Enter para continuar')
  return 'ok'
}

export async function vincularNaAbertura(
  io: IoDeAbertura,
  diretorioHome?: string,
): Promise<boolean> {
  const salva = await credencialSalva(diretorioHome)
  if (typeof salva === 'string') {
    io.definirLinhas([salva])
    await io.lerLinha('Enter para sair')
    return false
  }
  if (salva) {
    return true
  }
  const aviso = ['Gere o token em Dispositivos na web.']
  return (await pedirToken(io, diretorioHome, aviso)) === 'ok'
}
