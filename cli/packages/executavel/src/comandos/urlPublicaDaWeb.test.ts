import { describe, expect, it } from 'bun:test'
import { perfilDaUrlPublica, resolverUrlDaWeb } from '@executavel/comandos/urlPublicaDaWeb'

describe('url pública da web', () => {
  it('usa HIVECODE_URL_PUBLICA e trata localhost como perfil local', () => {
    const anterior = process.env.HIVECODE_URL_PUBLICA
    process.env.HIVECODE_URL_PUBLICA = 'http://127.0.0.1:8010/'
    expect(resolverUrlDaWeb()).toBe('http://127.0.0.1:8010')
    expect(perfilDaUrlPublica(resolverUrlDaWeb())).toBe('local')
    if (anterior === undefined) {
      delete process.env.HIVECODE_URL_PUBLICA
    } else {
      process.env.HIVECODE_URL_PUBLICA = anterior
    }
  })
})
