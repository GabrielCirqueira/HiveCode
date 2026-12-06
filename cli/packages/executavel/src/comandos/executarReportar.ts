import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { perfilDaUrlPublica, resolverUrlDaWeb } from '@executavel/comandos/urlPublicaDaWeb'
import {
  ArmazemDeCredenciaisEmArquivo,
  ClienteDeIngestaoHttp,
  carregarConfiguracaoDeUsuario,
  type DependenciasDoEnvioDeRelatorio,
  enviarRelatorioDeSessao,
  FilaDeRelatoriosPendentes,
  obterDiretorioPadraoDeJournals,
  type PedidoDeRelatorio,
  RepositorioDeJournalEmArquivo,
  salvarConfiguracaoDeUsuario,
  VERSAO_DO_HIVECODE,
} from '@hivecode/core'

type OpcoesDeReportar = {
  readonly argumentos: readonly string[]
  readonly diretorioHome?: string
  readonly lerLinha?: (prompt: string) => Promise<string | null>
}

type MontagemDoRelatorio = {
  readonly journal: RepositorioDeJournalEmArquivo
  readonly fila: FilaDeRelatoriosPendentes
  readonly deps: DependenciasDoEnvioDeRelatorio
}

function lerFlag(argumentos: readonly string[], flag: string): string | undefined {
  const indice = argumentos.indexOf(flag)
  const valor = indice === -1 ? undefined : argumentos[indice + 1]
  return valor && !valor.startsWith('-') ? valor : undefined
}

function credencialDe(diretorioHome?: string) {
  const perfil =
    carregarConfiguracaoDeUsuario(diretorioHome).perfilWeb ?? perfilDaUrlPublica(resolverUrlDaWeb())
  const salva = new ArmazemDeCredenciaisEmArquivo(diretorioHome).carregar(perfil)
  if (!salva) {
    return undefined
  }
  return { urlServidor: salva.urlServidor, credencial: salva.credencial, email: salva.email }
}

function montarDependencias(
  diretorioHome: string | undefined,
  confirmar: (resumo: string) => Promise<boolean>,
): MontagemDoRelatorio {
  const diretorio = obterDiretorioPadraoDeJournals(diretorioHome)
  const journal = new RepositorioDeJournalEmArquivo(diretorio)
  const fila = new FilaDeRelatoriosPendentes(join(diretorio, '..', 'relatorios-pendentes.json'))
  return {
    journal,
    fila,
    deps: {
      journal,
      cliente: new ClienteDeIngestaoHttp(VERSAO_DO_HIVECODE),
      obterCredencial: () => credencialDe(diretorioHome),
      confirmar,
      guardarPendente: (pedido) => fila.guardar(pedido),
    },
  }
}

async function lerDoTerminal(prompt: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  try {
    return (await rl.question(prompt)).trim()
  } finally {
    rl.close()
  }
}

async function confirmarNoTerminal(
  lerLinha: ((prompt: string) => Promise<string | null>) | undefined,
  resumo: string,
): Promise<boolean> {
  if (!lerLinha && !process.stdin.isTTY) {
    return true
  }
  const ler = lerLinha ?? lerDoTerminal
  const resposta = (await ler(`${resumo}\nEnviar este relatório? (s/N): `)) ?? ''
  return resposta.trim().toLowerCase() === 's'
}

async function resolverSessao(
  argumentos: readonly string[],
  journal: RepositorioDeJournalEmArquivo,
): Promise<string | undefined> {
  const explicita = lerFlag(argumentos, '--sessao')
  if (explicita) {
    return explicita
  }
  if (!argumentos.includes('--ultima')) {
    return undefined
  }
  const lista = [...(await journal.listar())].sort((a, b) =>
    (b.inicio ?? '').localeCompare(a.inicio ?? ''),
  )
  return lista[0]?.id
}

function copiarLink(link: string): void {
  const comando = process.platform === 'darwin' ? ['pbcopy'] : ['xclip', '-selection', 'clipboard']
  try {
    const proc = Bun.spawn(comando, { stdin: 'pipe', stdout: 'ignore', stderr: 'ignore' })
    proc.stdin.write(link)
    proc.stdin.end()
  } catch (erro) {
    void erro
  }
}

async function reenviarPendentes(montagem: MontagemDoRelatorio): Promise<string> {
  const linhas: string[] = []
  for (const pedido of await montagem.fila.listar()) {
    const resultado = await enviarRelatorioDeSessao(
      { ...pedido, jaConfirmado: true },
      montagem.deps,
    )
    if (resultado.link) {
      await montagem.fila.remover(pedido.idDaSessao)
      linhas.push(resultado.link)
    }
  }
  return linhas.length > 0 ? `${linhas.join('\n')}\n` : ''
}

export async function enviarRelatoriosPendentesDoInicio(diretorioHome?: string): Promise<void> {
  const montagem = montarDependencias(diretorioHome, async () => true)
  await reenviarPendentes(montagem)
}

async function garantirConsentimento(opcoes: OpcoesDeReportar): Promise<string | undefined> {
  if (carregarConfiguracaoDeUsuario(opcoes.diretorioHome).consentiuRelatorio) {
    return undefined
  }
  if (opcoes.argumentos.includes('--consentir')) {
    salvarConfiguracaoDeUsuario({ consentiuRelatorio: true }, opcoes.diretorioHome)
    return undefined
  }
  if (!opcoes.lerLinha) {
    return 'Confirme o envio do relatório com --consentir na primeira vez.\n'
  }
  const resposta = (await opcoes.lerLinha('Enviar este relatório para a web? (s/N): ')) ?? ''
  if (resposta.trim().toLowerCase() !== 's') {
    return 'Envio cancelado. O relatório não saiu da máquina.\n'
  }
  salvarConfiguracaoDeUsuario({ consentiuRelatorio: true }, opcoes.diretorioHome)
  return undefined
}

export async function executarReportar(opcoes: OpcoesDeReportar): Promise<{
  readonly codigoDeSaida: number
  readonly saida: string
}> {
  const montagem = montarDependencias(opcoes.diretorioHome, (resumo) =>
    confirmarNoTerminal(opcoes.lerLinha, resumo),
  )
  const recusa = await garantirConsentimento(opcoes)
  if (recusa) {
    return { codigoDeSaida: 1, saida: recusa }
  }
  const perfil =
    carregarConfiguracaoDeUsuario(opcoes.diretorioHome).perfilWeb ??
    perfilDaUrlPublica(resolverUrlDaWeb())
  const aviso =
    perfil === 'producao' ? '' : 'Aviso: perfil local. Este envio não vai para a produção.\n'
  const avisos = `${aviso}${await reenviarPendentes(montagem)}`
  const id = await resolverSessao(opcoes.argumentos, montagem.journal)
  if (!id) {
    return { codigoDeSaida: 1, saida: `${avisos}Informe --sessao <id> ou --ultima.\n` }
  }
  const nota = lerFlag(opcoes.argumentos, '--nota')
  const pedido: PedidoDeRelatorio = {
    idDaSessao: id,
    semConteudo: opcoes.argumentos.includes('--sem-conteudo'),
    ...(nota ? { nota } : {}),
  }
  const resultado = await enviarRelatorioDeSessao(pedido, montagem.deps)
  if (resultado.link) {
    copiarLink(resultado.link)
    return { codigoDeSaida: 0, saida: `${avisos}${resultado.resumo}\n${resultado.link}\n` }
  }
  const codigo = resultado.situacao === 'cancelado' || resultado.situacao === 'pendente' ? 0 : 1
  return { codigoDeSaida: codigo, saida: `${avisos}${resultado.resumo}\n` }
}

export async function textoDoRelatorioDaSessao(
  diretorioHome: string,
  idDaSessao: string,
  opcoes: { readonly nota: string; readonly apenasResumo: boolean; readonly consentir?: boolean },
): Promise<string> {
  if (!opcoes.apenasResumo && !carregarConfiguracaoDeUsuario(diretorioHome).consentiuRelatorio) {
    if (!opcoes.consentir) {
      return 'Na primeira vez, confirme com /reportar consentir confirmar.'
    }
    salvarConfiguracaoDeUsuario({ consentiuRelatorio: true }, diretorioHome)
  }
  const { deps } = montarDependencias(diretorioHome, async () => true)
  const resultado = await enviarRelatorioDeSessao(
    {
      idDaSessao,
      nota: opcoes.nota,
      semConteudo: false,
      jaConfirmado: true,
      apenasResumo: opcoes.apenasResumo,
    },
    deps,
  )
  return resultado.link ? `${resultado.resumo}\n${resultado.link}` : resultado.resumo
}
