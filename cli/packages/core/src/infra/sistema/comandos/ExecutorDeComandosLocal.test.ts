import { describe, expect, it } from 'bun:test'
import { mkdtempSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ExecutorDeComandosLocal } from '@/infra/sistema/comandos/ExecutorDeComandosLocal'

describe('ExecutorDeComandosLocal', () => {
  it('executa_comando_no_diretorio_fixo_e_captura_stdout_stderr_e_codigo', async () => {
    const pasta = realpathSync(mkdtempSync(join(tmpdir(), 'hivecode-cmd-')))
    const executor = new ExecutorDeComandosLocal()
    try {
      const resultado = await executor.executar({
        comando: 'pwd && echo erro >&2',
        diretorioDeTrabalho: pasta,
        tempoLimiteMs: 5_000,
        limiteDeSaidaEmBytes: 4_096,
      })

      expect(resultado.codigoDeSaida).toBe(0)
      expect(resultado.saidaPadrao.trim()).toBe(pasta)
      expect(resultado.saidaDeErro.trim()).toBe('erro')
      expect(resultado.foiTruncado).toBe(false)
      expect(resultado.expirouTempoLimite).toBe(false)
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  })

  it('trunca_saida_que_ultrapassa_o_limite_de_bytes', async () => {
    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-cmd-lim-'))
    const executor = new ExecutorDeComandosLocal()
    try {
      const resultado = await executor.executar({
        comando: 'printf "01234567890123456789012345678901234567890123456789"',
        diretorioDeTrabalho: pasta,
        tempoLimiteMs: 5_000,
        limiteDeSaidaEmBytes: 20,
      })

      expect(resultado.foiTruncado).toBe(true)
      expect(resultado.saidaPadrao.length).toBeLessThanOrEqual(20)
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  })

  it('encerra_comando_por_timeout_e_por_cancelamento_do_usuario', async () => {
    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-cmd-stop-'))
    const executor = new ExecutorDeComandosLocal()
    try {
      const timeout = await executor.executar({
        comando: 'sleep 5',
        diretorioDeTrabalho: pasta,
        tempoLimiteMs: 80,
        limiteDeSaidaEmBytes: 1_024,
      })
      expect(timeout.expirouTempoLimite).toBe(true)

      const controlador = new AbortController()
      setTimeout(() => controlador.abort(), 60)
      const interrompido = await executor.executar({
        comando: 'sleep 5',
        diretorioDeTrabalho: pasta,
        tempoLimiteMs: 5_000,
        limiteDeSaidaEmBytes: 1_024,
        sinalDeCancelamento: controlador.signal,
      })
      expect(interrompido.expirouTempoLimite).toBe(false)
      expect(interrompido.codigoDeSaida).not.toBe(0)
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  })
})
