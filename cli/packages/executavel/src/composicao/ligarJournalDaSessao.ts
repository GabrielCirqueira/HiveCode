import { spawnSync } from 'node:child_process'
import { basename } from 'node:path'
import {
  type BarramentoDeEventos,
  criarRegistroDeSessao,
  OuvinteDeRegistro,
  obterDiretorioPadraoDeJournals,
  RepositorioDeJournalEmArquivo,
  VERSAO_DO_HIVECODE,
} from '@hivecode/core'

function lerGit(
  diretorio: string,
): { readonly branch: string; readonly commit: string } | undefined {
  const branch = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: diretorio })
  const commit = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: diretorio })
  if (branch.status !== 0 || commit.status !== 0) {
    return undefined
  }
  const nome = branch.stdout.toString().trim()
  const hash = commit.stdout.toString().trim()
  if (nome.length === 0 || hash.length === 0) {
    return undefined
  }
  return { branch: nome, commit: hash }
}

export function ligarJournalDaSessao(opcoes: {
  readonly idDaSessao: string
  readonly diretorioHome: string
  readonly diretorioDoProjeto: string
  readonly barramento: BarramentoDeEventos
}): () => void {
  const ouvinte = new OuvinteDeRegistro(
    opcoes.idDaSessao,
    new RepositorioDeJournalEmArquivo(obterDiretorioPadraoDeJournals(opcoes.diretorioHome)),
    (mensagem) => {
      process.stderr.write(`${mensagem}\n`)
    },
    () => new Date().toISOString(),
  )
  const git = lerGit(opcoes.diretorioDoProjeto)
  ouvinte.registrar(
    criarRegistroDeSessao({ sequencia: 0, instante: new Date().toISOString() }, 'sessao_iniciada', {
      ambiente: {
        versaoDoCli: VERSAO_DO_HIVECODE,
        sistema: process.platform,
        bun: process.versions.bun ?? 'desconhecido',
        shell: process.env.SHELL ?? 'desconhecido',
        projeto: { nome: basename(opcoes.diretorioDoProjeto) },
        ...(git ? { git } : {}),
      },
    }),
  )
  return ouvinte.inscrever(opcoes.barramento)
}
