import { describe, expect, it } from 'bun:test'
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { verificarVinculacaoInicial } from '@executavel/comandos/verificarVinculacaoInicial'

function homeVazio(): string {
  return mkdtempSync(join(tmpdir(), 'hivecode-vinculo-'))
}

describe('verificarVinculacaoInicial', () => {
  it('recusa iniciar sem token mesmo quando o usuário só aperta Enter', async () => {
    const home = homeVazio()
    const resultado = await verificarVinculacaoInicial({
      diretorioHome: home,
      lerLinha: async () => '',
    })
    rmSync(home, { recursive: true, force: true })
    expect(resultado.permitirContinuar).toBe(false)
    expect(resultado.mensagem).toContain('conta da web')
  })

  it('segue direto quando a conta da web já está vinculada', async () => {
    const home = homeVazio()
    const pasta = join(home, '.config', 'hivecode')
    mkdirSync(pasta, { recursive: true })
    const arquivo = join(pasta, 'credenciais.producao.json')
    writeFileSync(
      arquivo,
      JSON.stringify({
        perfil: 'producao',
        urlServidor: 'https://hivecode.dev',
        credencial: 'hvc_teste_vinculo_inicial',
        email: 'conta@example.com',
        dispositivoUuid: 'disp-1',
        nomeDispositivo: 'dev',
        vinculadoEmUtc: '2026-12-06T00:00:00.000Z',
      }),
    )
    chmodSync(arquivo, 0o600)
    let perguntou = false
    const resultado = await verificarVinculacaoInicial({
      diretorioHome: home,
      lerLinha: async () => {
        perguntou = true
        return ''
      },
    })
    rmSync(home, { recursive: true, force: true })
    expect(resultado.permitirContinuar).toBe(true)
    expect(perguntou).toBe(false)
  })
})
