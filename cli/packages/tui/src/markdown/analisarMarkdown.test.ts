import { describe, expect, it } from 'bun:test'
import { analisarInlineMarkdown, textoVisivelInline } from '@tui/markdown/analisarInlineMarkdown'
import { analisarMarkdown } from '@tui/markdown/analisarMarkdown'
import { destacarBlocoDeCodigo, destacarLinhaDeCodigo } from '@tui/markdown/destacarCodigo'
import { formatarTabelaMarkdown } from '@tui/markdown/formatarTabelaMarkdown'

describe('markdown, destaque de sintaxe e tabelas', () => {
  it('analisa_titulos_h1_a_h6_listas_aninhadas_tarefas_escapes_e_tabelas', () => {
    const entrada = [
      '# H1 Principal',
      '#### Visão Geral',
      '###### Nota Final',
      '',
      'Veja **importante**, *detalhe*, \\*literal\\*, `npm test` e [docs](https://hivecode.dev).',
      '',
      '- [x] Concluída',
      '  - [ ] Subtarefa',
      '',
      '1. passo um',
      '2. passo dois',
      '',
      '> observação técnica',
      '',
      '| Camada | Descrição |',
      '| --- | --- |',
      '| **Backend** | `Symfony` API |',
      '',
      '```ts',
      'const total = 42',
      '```',
    ].join('\n')

    const blocos = analisarMarkdown(entrada)
    const titulos = blocos.filter((b) => b.tipo === 'titulo')
    expect(titulos.map((t) => t.nivel)).toEqual([1, 4, 6])
    expect(titulos[1]?.texto).toBe('Visão Geral')

    const listaOrdenada = blocos.find((b) => b.tipo === 'lista' && b.ordenada)
    expect(listaOrdenada?.tipo).toBe('lista')
    if (listaOrdenada?.tipo === 'lista') {
      expect(listaOrdenada.itens.map((item) => item.numero)).toEqual([1, 2])
      expect(listaOrdenada.itens.map((item) => item.texto)).toEqual(['passo um', 'passo dois'])
    }

    const listaTarefas = blocos.find((b) => b.tipo === 'lista' && !b.ordenada)
    expect(listaTarefas?.tipo).toBe('lista')
    if (listaTarefas?.tipo === 'lista') {
      expect(listaTarefas.itens[0]).toEqual({ texto: 'Concluída', nivel: 0, marcada: true })
      expect(listaTarefas.itens[1]).toEqual({ texto: 'Subtarefa', nivel: 1, marcada: false })
    }

    const inline = analisarInlineMarkdown(
      'Veja **importante**, *detalhe*, \\*literal\\*, `npm test` e [docs](https://hivecode.dev).',
    )
    expect(inline.map((s) => s.tipo)).toContain('negrito')
    expect(inline.map((s) => s.tipo)).toContain('italico')
    expect(inline.map((s) => s.tipo)).toContain('codigo')
    expect(inline.map((s) => s.tipo)).toContain('link')
    expect(textoVisivelInline('\\*literal\\*')).toBe('*literal*')
  })

  it('suporta_streaming_parcial_sem_lancar_excecao_e_destaca_tokens', () => {
    const aberto = analisarMarkdown('```ts\nconst nome: Texto = "mel" // comentario\nreturn 7')
    expect(aberto).toHaveLength(1)
    expect(aberto[0]?.tipo).toBe('codigo')

    const negritoAberto = analisarInlineMarkdown('Texto com **negrito sem fechar')
    expect(negritoAberto.map((s) => s.texto).join('')).toBe('Texto com **negrito sem fechar')

    const tabelaParcial = analisarMarkdown('| Col1 | Col2 |')
    expect(tabelaParcial).toEqual([{ tipo: 'paragrafo', texto: '| Col1 | Col2 |' }])

    const tokens = destacarLinhaDeCodigo('const nome: Texto = "mel" // comentario', 'ts')
    expect(tokens.some((t) => t.tipo === 'palavra_chave' && t.texto === 'const')).toBe(true)
    expect(tokens.some((t) => t.tipo === 'tipo' && t.texto === 'Texto')).toBe(true)
    expect(tokens.some((t) => t.tipo === 'string' && t.texto === '"mel"')).toBe(true)
    expect(tokens.some((t) => t.tipo === 'comentario')).toBe(true)

    const linhas = destacarBlocoDeCodigo('const x = 1\nconst y = 2', 'ts')
    expect(linhas).toHaveLength(2)
  })

  it('formata_tabelas_com_inline_largura_visivel_e_quebra_de_celulas_longas', () => {
    const unicode = formatarTabelaMarkdown(
      ['**Camada**', 'Detalhes'],
      [['**Backend**', 'Texto muito longo que precisa quebrar dentro da coluna']],
      'single',
      { suportaUnicode: true, larguraMaximaColuna: 20 },
    )
    expect(unicode.bordaSuperior).toContain('┌')
    expect(unicode.cabecalho).toContain('│ Camada')
    expect(unicode.cabecalho).not.toContain('**')
    expect(unicode.linhas[0]?.texto).toContain('Backend')
    expect(unicode.linhas[0]?.texto).not.toContain('**')
    expect(unicode.linhas.length).toBeGreaterThan(1)

    const ascii = formatarTabelaMarkdown(['Col', 'Valor'], [['a', '12345']], 'single', {
      suportaUnicode: false,
    })
    expect(ascii.bordaSuperior).toContain('+')
    expect(ascii.cabecalho).toContain('| Col')
  })
})
