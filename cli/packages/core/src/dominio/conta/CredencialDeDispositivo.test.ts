import { describe, expect, it } from 'bun:test'
import { validarUrlParaPerfil } from '@/dominio/conta/CredencialDeDispositivo'

describe('validarUrlParaPerfil', () => {
  it('aceita http só no localhost e https só na produção', () => {
    expect(validarUrlParaPerfil('local', 'http://localhost:8010').ok).toBe(true)
    expect(validarUrlParaPerfil('local', 'https://hivecode.dev').ok).toBe(false)
    expect(validarUrlParaPerfil('producao', 'https://hivecode.dev').ok).toBe(true)
    expect(validarUrlParaPerfil('producao', 'http://localhost:8010').ok).toBe(false)
    expect(validarUrlParaPerfil('producao', 'http://servidor-remoto.com').ok).toBe(false)
  })
})
