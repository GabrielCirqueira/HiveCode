import { describe, expect, it } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { executarComandoCli } from '@executavel/comandos/executarComandoCli'
import { montarAplicacao } from '@executavel/composicao/montarAplicacao'
import { type ClienteDeProvedor, VERSAO_DO_HIVECODE } from '@hivecode/core'
import { formatarEventoParaExibicao } from '@hivecode/tui'

function prepararProjetoTemporario(): {
  readonly base: string
  readonly projeto: string
  readonly home: string
} {
  const base = mkdtempSync(join(tmpdir(), 'hivecode-exec-'))
  const projeto = join(base, 'projeto')
  const home = join(base, 'home')
  mkdirSync(projeto, { recursive: true })
  mkdirSync(home, { recursive: true })
  writeFileSync(
    join(projeto, 'providers.json'),
    JSON.stringify({
      provedores: [
        {
          id: 'groq',
          urlBase: 'https://api.groq.com/openai/v1',
          modelo: 'llama-3.3-70b',
          variavelDaChave: 'GROQ_API_KEY',
          prioridade: 1,
          tipoDeCota: 'dia',
          privacidade: 'nao_treina',
          ligado: true,
        },
      ],
    }),
    'utf8',
  )
  writeFileSync(join(projeto, '.env'), 'GROQ_API_KEY=chave-teste-1234\n', 'utf8')
  return { base, projeto, home }
}

describe('executarComandoCli (version, logs, doctor, run e interativo)', () => {
  it('exibe_versao_ajuda_e_abre_ou_le_o_ultimo_log_disponivel', async () => {
    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-cli-logs-'))
    const abertos: string[] = []
    try {
      expect(await executarComandoCli(['--version'])).toEqual({
        codigoDeSaida: 0,
        saida: `hivecode ${VERSAO_DO_HIVECODE}\n`,
      })
      expect((await executarComandoCli(['--help'])).saida).toContain('hivecode doctor')

      const semLog = await executarComandoCli(['logs'], { diretorioDeLogs: pasta })
      expect(semLog.codigoDeSaida).toBe(1)

      const arquivoLog = join(pasta, 'hivecode.log')
      writeFileSync(arquivoLog, '{"nivel":"info","mensagem":"pronto"}\n', 'utf8')

      expect(await executarComandoCli(['logs', '--caminho'], { diretorioDeLogs: pasta })).toEqual({
        codigoDeSaida: 0,
        saida: `${arquivoLog}\n`,
      })
      expect((await executarComandoCli(['logs'], { diretorioDeLogs: pasta })).saida).toContain(
        'pronto',
      )
      const abrir = await executarComandoCli(['logs', '--abrir'], {
        diretorioDeLogs: pasta,
        abrirArquivo: (alvo) => abertos.push(alvo),
      })
      expect(abrir.codigoDeSaida).toBe(0)
      expect(abertos).toEqual([arquivoLog])
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  })

  it('executa_doctor_validando_configuracao_chaves_e_conectividade', async () => {
    const { base, projeto, home } = prepararProjetoTemporario()
    try {
      const ok = await executarComandoCli(['doctor'], {
        diretorioDoProjeto: projeto,
        diretorioHome: home,
        buscarHttp: (async () =>
          new Response('{"data":[]}', { status: 200 })) as unknown as typeof fetch,
      })
      expect(ok.codigoDeSaida).toBe(0)
      expect(ok.saida).toContain('conexão OK')
      expect(ok.saida).not.toContain('chave-teste-1234')

      const semConfig = await executarComandoCli(['doctor', '--offline'], {
        diretorioDoProjeto: home,
        diretorioHome: home,
      })
      expect(semConfig.codigoDeSaida).toBe(1)
    } finally {
      rmSync(base, { recursive: true, force: true })
    }
  })

  it('executa_modo_run_e_modo_interativo_com_raiz_de_composicao_real', async () => {
    const { base, projeto, home } = prepararProjetoTemporario()
    try {
      const clienteFalso: ClienteDeProvedor = {
        id: 'falso',
        async conversar() {
          return { texto: 'Resposta simulada', chamadas: [] }
        },
      }
      const criarAplicacao = (opcoes: Parameters<typeof montarAplicacao>[0]) =>
        montarAplicacao({
          ...opcoes,
          diretorioDoProjeto: projeto,
          diretorioHome: home,
          clienteSubstituto: clienteFalso,
        })

      const runVazio = await executarComandoCli(['run'])
      expect(runVazio.codigoDeSaida).toBe(1)

      const runOk = await executarComandoCli(['run', 'explique o projeto'], { criarAplicacao })
      expect(runOk.codigoDeSaida).toBe(0)
      expect(runOk.saida).toContain('Resposta simulada')

      const entradas = ['/ajuda', '/provedores', 'oi', '/limpar', '/sair']
      const saidas: string[] = []
      const interativo = await executarComandoCli([], {
        criarAplicacao,
        lerLinha: async () => entradas.shift() ?? null,
        escreverSaida: (texto) => saidas.push(texto),
      })
      expect(interativo.codigoDeSaida).toBe(0)
      const textoCompleto = saidas.join('')
      expect(textoCompleto).toContain('Comandos disponíveis')
      expect(textoCompleto).toContain('Estado do pool de provedores')
      expect(textoCompleto).toContain('Resposta simulada')
      expect(textoCompleto).toContain('Encerrando o Hivecode.')
    } finally {
      rmSync(base, { recursive: true, force: true })
    }
  })

  it('formata_todos_os_eventos_na_tui_usando_consumo_exaustivo', () => {
    expect(formatarEventoParaExibicao({ tipo: 'TextoRecebido', trecho: 'oi' })).toBe('oi')
    expect(formatarEventoParaExibicao({ tipo: 'ErroOcorrido', mensagem: 'falha' })).toContain(
      'falha',
    )
  })
})
