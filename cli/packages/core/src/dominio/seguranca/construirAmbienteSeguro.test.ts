import { describe, expect, it } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { AvaliadorDePermissao } from '@/aplicacao/permissoes/AvaliadorDePermissao'
import { construirAmbienteSeguro } from '@/dominio/seguranca/construirAmbienteSeguro'
import { ehComandoSensivel } from '@/dominio/seguranca/ehComandoSensivel'
import { ocultarSegredos } from '@/dominio/seguranca/ocultarSegredos'
import { ExecutorDeComandosLocal } from '@/infra/sistema/comandos/ExecutorDeComandosLocal'
import { BarramentoDeEventosFalso } from '@/suporte-de-testes/observabilidade/BarramentoDeEventosFalso'
import { ResolvedorDeChavesFalso } from '@/suporte-de-testes/provedores/ResolvedorDeChavesFalso'

describe('seguranca de ambiente, redacao forte e comandos sensiveis', () => {
  it('filtra_chaves_do_ambiente_respeita_permitir_e_nao_vaza_em_subprocesso_real', async () => {
    const ambienteSeguro = construirAmbienteSeguro({
      ambiente: {
        PATH: '/usr/local/bin:/usr/bin:/bin',
        HOME: '/home/dev',
        GROQ_API_KEY: 'gsk_segredo_real_1234',
        AWS_SECRET_ACCESS_KEY: 'aws-segredo',
        GITHUB_TOKEN: 'ghp_123456',
        MINHA_APP_TOKEN: 'manter-por-excecao',
        MINHA_VAR_COMUM: 'visivel',
      },
      variaveisBloqueadas: ['GROQ_API_KEY'],
      permitir: ['MINHA_APP_TOKEN'],
    })

    expect(ambienteSeguro.GROQ_API_KEY).toBeUndefined()
    expect(ambienteSeguro.AWS_SECRET_ACCESS_KEY).toBeUndefined()
    expect(ambienteSeguro.GITHUB_TOKEN).toBeUndefined()
    expect(ambienteSeguro.MINHA_APP_TOKEN).toBe('manter-por-excecao')
    expect(ambienteSeguro.MINHA_VAR_COMUM).toBe('visivel')

    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-env-'))
    try {
      const executor = new ExecutorDeComandosLocal(ambienteSeguro)
      const res = await executor.executar({
        comando: 'printf "%s|%s" "$GROQ_API_KEY" "$MINHA_VAR_COMUM"',
        diretorioDeTrabalho: pasta,
        tempoLimiteMs: 5_000,
        limiteDeSaidaEmBytes: 10_000,
      })
      expect(res.saidaPadrao).toBe('|visivel')
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  })

  it('redige_segredos_em_base64_hex_url_e_prefixos_conhecidos', () => {
    const chave = 'chave-super-secreta-9876'
    const base64 = Buffer.from(chave, 'utf8').toString('base64')
    const hex = Buffer.from(chave, 'utf8').toString('hex')
    const url = encodeURIComponent('segredo/com+espaco=1')

    expect(ocultarSegredos(`b64=${base64}`, [chave])).toBe('b64=[REDIGIDO]')
    expect(ocultarSegredos(`hex=${hex}`, [chave])).toBe('hex=[REDIGIDO]')
    expect(ocultarSegredos(`url=${url}`, ['segredo/com+espaco=1'])).toBe('url=[REDIGIDO]')
    expect(ocultarSegredos('tok mstrl_abc123456789 fim', [])).toBe('tok [REDIGIDO] fim')
    expect(ocultarSegredos('tok nvapi-abc123456789 fim', [])).toBe('tok [REDIGIDO] fim')
    expect(ocultarSegredos('tok sk-or-v1-abc123456789 fim', [])).toBe('tok [REDIGIDO] fim')
  })

  it('forca_aprovacao_em_comandos_sensiveis_e_redige_alvo_e_detalhe_no_dialogo', async () => {
    expect(ehComandoSensivel('env')).toBe(true)
    expect(ehComandoSensivel('cat .env')).toBe(true)
    expect(ehComandoSensivel('cat .env.example')).toBe(false)
    expect(ehComandoSensivel('ls -la')).toBe(false)

    const pedidos: { readonly alvo: string; readonly detalhe: string }[] = []
    const barramento = new BarramentoDeEventosFalso()
    const avaliador = new AvaliadorDePermissao({
      modoAutomatico: true,
      regras: [
        { ferramenta: 'executarComando', tipoDeAlvo: 'comando', padrao: '*', acao: 'permitir' },
      ],
      barramentoDeEventos: barramento,
      resolvedorDeChaves: new ResolvedorDeChavesFalso({ K: 'segredo-no-alvo-999' }),
      solicitador: {
        async solicitar(pedido) {
          pedidos.push({ alvo: pedido.alvo, detalhe: pedido.detalhe })
          return 'negar'
        },
      },
    })

    const res = await avaliador.verificar({
      ferramenta: 'executarComando',
      tipoDeAlvo: 'comando',
      alvo: 'cat .env && echo segredo-no-alvo-999',
      detalhe: 'Executar cat .env && echo segredo-no-alvo-999',
    })

    expect(res.permitido).toBe(false)
    expect(pedidos).toHaveLength(1)
    expect(pedidos[0]?.alvo).not.toContain('segredo-no-alvo-999')
    expect(pedidos[0]?.detalhe).toContain('[AVISO: pode expor chaves]')
    expect(pedidos[0]?.detalhe).not.toContain('segredo-no-alvo-999')
  })
})
