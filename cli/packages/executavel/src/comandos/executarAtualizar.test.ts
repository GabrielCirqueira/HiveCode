import { describe, expect, it } from 'bun:test'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { compararSemver, executarAtualizar } from '@executavel/comandos/executarAtualizar'

function criarServidorDeReleaseFake(asset: string, binario: Buffer, obterCorromper: () => boolean) {
  const hash = createHash('sha256').update(binario).digest('hex')
  return Bun.serve({
    port: 0,
    fetch(req) {
      const caminho = new URL(req.url).pathname
      if (caminho.endsWith('/releases')) {
        return Response.json([
          { tag_name: 'hivecode-v0.9.0-rc.1', draft: false, prerelease: true },
          { tag_name: 'hivecode-v0.2.0', draft: false, prerelease: false },
        ])
      }
      if (caminho.endsWith('/SHA256SUMS')) return new Response(`${hash}  ${asset}\n`)
      if (caminho.endsWith(`/${asset}`)) {
        return new Response(obterCorromper() ? Buffer.concat([binario, Buffer.from('X')]) : binario)
      }
      return new Response('nao encontrado', { status: 404 })
    },
  })
}

async function executarInstaladorComBase(
  script: string,
  pasta: string,
  base: string,
): Promise<{ codigo: number; saida: string; erro: string }> {
  const processo = Bun.spawn(['bash', script], {
    env: {
      ...process.env,
      HIVECODE_BIN: pasta,
      HIVECODE_API_BASE: base,
      HIVECODE_DOWNLOAD_BASE: base,
    },
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const [saida, erro, codigo] = await Promise.all([
    new Response(processo.stdout).text(),
    new Response(processo.stderr).text(),
    processo.exited,
  ])
  return { codigo, saida, erro }
}

describe('executarAtualizar', () => {
  it('verifica_versao_ignora_prerelease_valida_checksum_e_atualiza_atomicamente', async () => {
    expect(compararSemver('0.2.0', '0.1.0')).toBeGreaterThan(0)
    expect(compararSemver('0.2.0', '0.2.0')).toBe(0)

    const conteudoNovo = Buffer.from('#!/bin/sh\necho 0.2.0\n')
    const hashCorreto = createHash('sha256').update(conteudoNovo).digest('hex')
    let corromperChecksum = false

    const buscarFalso = (async (url: string | URL | Request) => {
      const s = String(url)
      if (s.endsWith('/releases')) {
        return new Response(
          JSON.stringify([
            { tag_name: 'hivecode-v0.3.0-rc.1', draft: false, prerelease: true },
            { tag_name: 'hivecode-v0.2.0', draft: false, prerelease: false },
          ]),
          { status: 200 },
        )
      }
      if (s.endsWith('/SHA256SUMS')) {
        const hash = corromperChecksum ? '0'.repeat(64) : hashCorreto
        return new Response(`${hash}  hivecode-linux-x64\n`, { status: 200 })
      }
      return new Response(conteudoNovo, { status: 200 })
    }) as unknown as typeof fetch

    const verificacao = await executarAtualizar({
      apenasVerificar: true,
      versaoAtual: '0.1.0',
      buscarHttp: buscarFalso,
    })
    expect(verificacao.codigoDeSaida).toBe(0)
    expect(verificacao.saida).toContain('0.2.0')

    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-upd-'))
    const binario = join(pasta, 'hivecode')
    writeFileSync(binario, 'versao antiga')
    try {
      corromperChecksum = true
      const falhou = await executarAtualizar({
        versaoAtual: '0.1.0',
        plataforma: 'linux',
        arquitetura: 'x64',
        caminhoBinario: binario,
        buscarHttp: buscarFalso,
      })
      expect(falhou.codigoDeSaida).toBe(1)
      expect(readFileSync(binario, 'utf8')).toBe('versao antiga')

      corromperChecksum = false
      const sucesso = await executarAtualizar({
        versaoAtual: '0.1.0',
        plataforma: 'linux',
        arquitetura: 'x64',
        caminhoBinario: binario,
        buscarHttp: buscarFalso,
      })
      expect(sucesso.codigoDeSaida).toBe(0)
      expect(readFileSync(binario, 'utf8')).toContain('0.2.0')
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  })

  it('instalar_sh_valida_checksum_e_aborta_em_hash_divergente', async () => {
    const binarioFake = Buffer.from('#!/bin/sh\necho "hivecode 0.2.0"\n')
    const arch = process.arch === 'arm64' ? 'arm64' : 'x64'
    const os = process.platform === 'darwin' ? 'darwin' : 'linux'
    const asset = `hivecode-${os}-${arch}`
    let corromper = false
    const servidor = criarServidorDeReleaseFake(asset, binarioFake, () => corromper)
    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-inst-'))
    const script = resolve(import.meta.dir, '../../../../scripts/instalar.sh')
    const base = `http://127.0.0.1:${servidor.port}`
    try {
      corromper = true
      const falha = await executarInstaladorComBase(script, pasta, base)
      expect(falha.codigo).not.toBe(0)
      expect(falha.erro).toContain('SHA256')
      expect(existsSync(join(pasta, 'hivecode'))).toBe(false)

      corromper = false
      const ok = await executarInstaladorComBase(script, pasta, base)
      expect(ok.codigo).toBe(0)
      expect(ok.saida).toContain('SHA256 verificado')
      expect(ok.saida).toContain('hivecode 0.2.0')
      expect(existsSync(join(pasta, 'hivecode'))).toBe(true)
    } finally {
      servidor.stop(true)
      rmSync(pasta, { recursive: true, force: true })
    }
  })
})
