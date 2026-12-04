import { describe, expect, it } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { executarComandoCli } from '@executavel/executarComandoCli'
import { formatarEventoParaExibicao } from '@hivecode/tui'

describe('executarComandoCli e exibição de eventos na TUI', () => {
  it('exibe_versao_e_abre_ou_le_o_ultimo_log_disponivel', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-cli-logs-'))
    const abertos: string[] = []
    try {
      expect(executarComandoCli(['--version'])).toEqual({
        codigoDeSaida: 0,
        saida: 'hivecode 0.1.0\n',
      })

      const semLog = executarComandoCli(['logs'], { diretorioDeLogs: pasta })
      expect(semLog.codigoDeSaida).toBe(1)

      const arquivoLog = join(pasta, 'hivecode.log')
      writeFileSync(arquivoLog, '{"nivel":"info","mensagem":"pronto"}\n', 'utf8')

      const caminho = executarComandoCli(['logs', '--caminho'], { diretorioDeLogs: pasta })
      expect(caminho).toEqual({ codigoDeSaida: 0, saida: `${arquivoLog}\n` })

      const leitura = executarComandoCli(['logs'], { diretorioDeLogs: pasta })
      expect(leitura.codigoDeSaida).toBe(0)
      expect(leitura.saida).toContain('pronto')

      const abrir = executarComandoCli(['logs', '--abrir'], {
        diretorioDeLogs: pasta,
        abrirArquivo: (alvo) => abertos.push(alvo),
      })
      expect(abrir.codigoDeSaida).toBe(0)
      expect(abertos).toEqual([arquivoLog])
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  })

  it('formata_todos_os_eventos_na_tui_usando_consumo_exaustivo', () => {
    expect(formatarEventoParaExibicao({ tipo: 'TextoRecebido', trecho: 'oi' })).toBe('oi')
    expect(
      formatarEventoParaExibicao({ tipo: 'FerramentaIniciada', nome: 'lerArquivo' }),
    ).toContain('lerArquivo')
    expect(
      formatarEventoParaExibicao({
        tipo: 'FerramentaConcluida',
        nome: 'lerArquivo',
        sucesso: true,
      }),
    ).toContain('concluída')
    expect(
      formatarEventoParaExibicao({ tipo: 'ProvedorTrocado', de: 'groq', para: 'cerebras' }),
    ).toContain('cerebras')
    expect(
      formatarEventoParaExibicao({
        tipo: 'AprovacaoSolicitada',
        acao: 'executarComando',
        detalhe: 'bun test',
      }),
    ).toContain('bun test')
    expect(formatarEventoParaExibicao({ tipo: 'ErroOcorrido', mensagem: 'falha' })).toContain(
      'falha',
    )
  })
})
