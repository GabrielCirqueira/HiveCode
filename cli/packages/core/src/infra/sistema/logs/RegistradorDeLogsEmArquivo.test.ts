import { describe, expect, it } from 'bun:test'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  lerUltimoLog,
  localizarUltimoLog,
  obterDiretorioPadraoDeLogs,
} from '@/infra/sistema/logs/localizarUltimoLog'
import { RegistradorDeLogsEmArquivo } from '@/infra/sistema/logs/RegistradorDeLogsEmArquivo'
import { RegistradorDeLogsFalso } from '@/suporte-de-testes/observabilidade/RegistradorDeLogsFalso'
import { ResolvedorDeChavesFalso } from '@/suporte-de-testes/provedores/ResolvedorDeChavesFalso'
import { RelogioFalso } from '@/suporte-de-testes/sistema/RelogioFalso'

describe('RegistradorDeLogsEmArquivo e localizarUltimoLog', () => {
  it('filtra_por_nivel_correlaciona_sessao_redige_segredos_e_omite_conversas', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-logs-'))
    try {
      const logger = new RegistradorDeLogsEmArquivo({
        diretorioDeLogs: pasta,
        relogio: new RelogioFalso(Date.UTC(2026, 0, 1, 15, 0, 0)),
        nivelMinimo: 'info',
        resolvedorDeChaves: new ResolvedorDeChavesFalso({ GROQ_API_KEY: 'chave-log-secreta-99' }),
      })
      const loggerSessao = logger.comSessao('sessao-42')

      loggerSessao.registrar('depuracao', 'nao deve gravar')
      loggerSessao.registrar('aviso', 'falha com chave-log-secreta-99', {
        provedor: 'groq',
        detalhe: 'Bearer token-inline-xyz',
        conteudo: 'texto privado da conversa',
        mensagens: ['oi'],
      })

      const leitura = lerUltimoLog(pasta)
      expect(leitura).toBeDefined()
      expect(leitura?.caminho).toBe(join(pasta, 'hivecode.log'))
      const linhas = leitura?.conteudo.split('\n') ?? []
      expect(linhas).toHaveLength(1)
      const entrada = JSON.parse(linhas[0] ?? '{}') as Record<string, unknown>
      expect(entrada.nivel).toBe('aviso')
      expect(entrada.sessaoId).toBe('sessao-42')
      expect(entrada.ocorridoEmUtc).toBe('2026-01-01T15:00:00.000Z')
      expect(entrada.mensagem).toBe('falha com [REDIGIDO]')
      expect(entrada.contexto).toEqual({
        provedor: 'groq',
        detalhe: 'Bearer [REDIGIDO]',
        conteudo: '[OMITIDO]',
        mensagens: '[OMITIDO]',
      })
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  })

  it('rotaciona_arquivos_quando_atinge_tamanho_maximo_respeitando_limite_de_arquivos', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-rotacao-'))
    try {
      const logger = new RegistradorDeLogsEmArquivo({
        diretorioDeLogs: pasta,
        relogio: new RelogioFalso(),
        tamanhoMaximoEmBytes: 160,
        maximoDeArquivos: 3,
      })

      for (let i = 0; i < 8; i++) {
        logger.registrar('info', `evento de diagnostico numero ${i} com texto longo o suficiente`)
      }

      const arquivos = readdirSync(pasta).sort()
      expect(arquivos).toEqual(['hivecode.1.log', 'hivecode.2.log', 'hivecode.log'])
      expect(localizarUltimoLog(pasta)).toBe(join(pasta, 'hivecode.log'))
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  })

  it('nao_derruba_execucao_em_erro_de_disco_e_suporta_fake_e_caminho_padrao', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-log-erro-'))
    const arquivoBloqueador = join(pasta, 'nao-eh-pasta')
    writeFileSync(arquivoBloqueador, 'bloqueio', 'utf8')
    const erros: unknown[] = []
    try {
      const logger = new RegistradorDeLogsEmArquivo({
        diretorioDeLogs: arquivoBloqueador,
        relogio: new RelogioFalso(),
        aoFalhar: (erro) => erros.push(erro),
      })

      logger.registrar('erro', 'falha esperada de escrita')

      expect(erros).toHaveLength(1)
      expect(obterDiretorioPadraoDeLogs('/home/usuario')).toBe(
        '/home/usuario/.local/share/hivecode/logs',
      )

      const fake = new RegistradorDeLogsFalso()
      fake.comSessao('s-1').registrar('info', 'teste', { passo: 1 })
      expect(fake.entradas).toHaveLength(1)
      expect(fake.entradas[0]?.sessaoId).toBe('s-1')
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  })
})
