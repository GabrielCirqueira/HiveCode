import { describe, expect, it } from 'bun:test'
import { criarRegistroDeSessao } from '@/dominio/sessao/RegistroDeSessao'
import { LIMITE_DE_BYTES_DO_REGISTRO, truncarRegistro } from '@/dominio/sessao/truncarRegistro'

describe('truncarRegistro', () => {
  it('marca_truncado_e_preserva_inicio_e_fim_de_texto_grande', () => {
    const enorme = `${'inicio-'.repeat(20)}${'x'.repeat(LIMITE_DE_BYTES_DO_REGISTRO)}${'fim-'.repeat(20)}`
    const registro = criarRegistroDeSessao(
      { sequencia: 1, instante: '2026-12-06T18:00:00.000Z' },
      'arquivo_lido',
      { caminho: 'a.ts', tamanho: enorme.length, conteudo: enorme },
    )
    const truncado = truncarRegistro(registro)
    expect(truncado.truncado).toBe(true)
    expect(truncado.bytesOriginais).toBeGreaterThan(LIMITE_DE_BYTES_DO_REGISTRO)
    expect(Buffer.byteLength(JSON.stringify(truncado))).toBeLessThanOrEqual(
      LIMITE_DE_BYTES_DO_REGISTRO,
    )
    expect(truncado.tipo === 'arquivo_lido' && truncado.dados.conteudo.startsWith('inicio-')).toBe(
      true,
    )
    expect(truncado.tipo === 'arquivo_lido' && truncado.dados.conteudo.endsWith('fim-')).toBe(true)
  })
})
