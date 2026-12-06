import { describe, expect, it } from 'bun:test'
import { resolverPreferencias } from '@/dominio/configuracao/PreferenciasDoCli'

describe('resolverPreferencias', () => {
  it('projeto vence a web e a web vence o padrão', () => {
    const resolvidas = resolverPreferencias(
      { limiteDePassos: 8 },
      { limiteDePassos: 40, idioma: 'en' },
    )
    const limite = resolvidas.find((item) => item.chave === 'limiteDePassos')
    const idioma = resolvidas.find((item) => item.chave === 'idioma')
    const quando = resolvidas.find((item) => item.chave === 'verificacaoQuando')
    expect(limite).toEqual({ chave: 'limiteDePassos', valor: '8', origem: 'projeto' })
    expect(idioma).toEqual({ chave: 'idioma', valor: 'en', origem: 'web' })
    expect(quando).toEqual({ chave: 'verificacaoQuando', valor: 'apos_editar', origem: 'padrao' })
  })
})
