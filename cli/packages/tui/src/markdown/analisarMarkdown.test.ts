import { describe, expect, it } from 'bun:test'
import { analisarInlineMarkdown } from '@tui/markdown/analisarInlineMarkdown'
import { analisarMarkdown } from '@tui/markdown/analisarMarkdown'
import { destacarBlocoDeCodigo, destacarLinhaDeCodigo } from '@tui/markdown/destacarCodigo'
import { formatarTabelaMarkdown } from '@tui/markdown/formatarTabelaMarkdown'

describe('markdown, destaque de sintaxe e tabelas', () => {
  it('analisa_titulos_paragrafos_listas_citacoes_tabelas_e_blocos_de_codigo', () => {
    const entrada = [
      '# Resumo',
      '',
      'Veja **importante**, *detalhe*, `npm test` e [docs](https://hivecode.dev).',
      '',
      '- item um',
      '- item dois',
      '',
      '1. passo um',
      '2. passo dois',
      '',
      '> observação técnica',
      '',
      '| Provedor | Cota |',
      '| --- | --- |',
      '| groq | dia |',
      '| cerebras | minuto |',
      '',
      '```ts',
      'const total = 42',
      '```',
    ].join('\n')

    const blocos = analisarMarkdown(entrada)
    expect(blocos.map((b) => b.tipo)).toEqual([
      'titulo',
      'paragrafo',
      'lista',
      'lista',
      'citacao',
      'tabela',
      'codigo',
    ])

    const inline = analisarInlineMarkdown(
      'Veja **importante**, *detalhe*, `npm test` e [docs](https://hivecode.dev).',
    )
    expect(inline.map((s) => s.tipo)).toContain('negrito')
    expect(inline.map((s) => s.tipo)).toContain('italico')
    expect(inline.map((s) => s.tipo)).toContain('codigo')
    expect(inline.map((s) => s.tipo)).toContain('link')
  })

  it('suporta_bloco_de_codigo_aberto_durante_streaming_e_destaca_tokens', () => {
    const blocos = analisarMarkdown('```ts\nconst nome: Texto = "mel" // comentario\nreturn 7')
    expect(blocos).toHaveLength(1)
    expect(blocos[0]?.tipo).toBe('codigo')

    const tokens = destacarLinhaDeCodigo('const nome: Texto = "mel" // comentario', 'ts')
    expect(tokens.some((t) => t.tipo === 'palavra_chave' && t.texto === 'const')).toBe(true)
    expect(tokens.some((t) => t.tipo === 'tipo' && t.texto === 'Texto')).toBe(true)
    expect(tokens.some((t) => t.tipo === 'string' && t.texto === '"mel"')).toBe(true)
    expect(tokens.some((t) => t.tipo === 'comentario')).toBe(true)

    const linhas = destacarBlocoDeCodigo('const x = 1\nconst y = 2', 'ts')
    expect(linhas).toHaveLength(2)
    expect(linhas[1]?.numero).toBe(2)
  })

  it('formata_tabelas_com_bordas_unicode_ou_ascii', () => {
    const unicode = formatarTabelaMarkdown(['Col', 'Valor'], [['a', '12345']], 'rounded')
    expect(unicode.bordaSuperior).toContain('┌')
    expect(unicode.cabecalho).toContain('│ Col')
    expect(unicode.linhas[0]?.texto).toContain('12345')

    const ascii = formatarTabelaMarkdown(['Col', 'Valor'], [['a', '12345']], 'single')
    expect(ascii.bordaSuperior).toContain('+')
    expect(ascii.cabecalho).toContain('| Col')
  })
})
