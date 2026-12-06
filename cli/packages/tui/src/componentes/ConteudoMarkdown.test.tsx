import { describe, expect, it } from 'bun:test'
import { testRender } from '@opentui/react/test-utils'
import { ConteudoMarkdown } from '@tui/componentes/ConteudoMarkdown'
import { truncarPorPalavra } from '@tui/layout/truncarTextoVisual'
import { detectarCapacidadesDoTerminal } from '@tui/temas/detectarTerminal'
import { obterTema } from '@tui/temas/obterTema'
import { act } from 'react'

describe('ConteudoMarkdown (OpenTUI + React)', () => {
  it('renderiza_titulos_listas_tabelas_e_blocos_de_codigo_numerados', async () => {
    const capacidades = detectarCapacidadesDoTerminal({
      COLORTERM: 'truecolor',
      LANG: 'pt_BR.UTF-8',
    })
    const tema = obterTema('escuro', capacidades)
    const markdown = [
      '# Plano de ação',
      '',
      'Corrigido com **sucesso** em `src/app.ts`.',
      '',
      '- item alfa',
      '- item beta',
      '',
      '| Arquivo | Status |',
      '| --- | --- |',
      '| app.ts | ok |',
      '',
      '```ts',
      'const versao = "0.1.0"',
      'return versao',
      '```',
    ].join('\n')

    let cena!: Awaited<ReturnType<typeof testRender>>
    await act(async () => {
      cena = await testRender(<ConteudoMarkdown conteudo={markdown} tema={tema} />, {
        width: 70,
        height: 28,
      })
    })

    try {
      await cena.renderOnce()
      const quadro = cena.captureCharFrame()
      expect(quadro).toContain('Plano de ação')
      expect(quadro).toContain('Corrigido com sucesso em src/app.ts')
      expect(quadro).toContain('item alfa')
      expect(quadro).toContain('Arquivo')
      expect(quadro).toContain('app.ts')
      expect(quadro).toContain('ts · 2 linhas')
      expect(quadro).toContain('1 const versao = "0.1.0"')
      expect(quadro).toContain('2 return versao')
    } finally {
      cena.renderer.destroy()
    }
  })

  it('renderiza_inline_em_citacao_omite_numero_em_bloco_de_1_linha_e_trunca_por_palavra', async () => {
    expect(truncarPorPalavra('analise o sistema todo', 20)).toBe('analise o sistema…')
    const capacidades = detectarCapacidadesDoTerminal({
      COLORTERM: 'truecolor',
      LANG: 'pt_BR.UTF-8',
    })
    const tema = obterTema('escuro', capacidades)
    const markdown = [
      '> ⚠️ **Atenção**: veja o [painel](https://exemplo.test).',
      '',
      '```bash',
      'make push',
      '```',
    ].join('\n')

    let cena!: Awaited<ReturnType<typeof testRender>>
    await act(async () => {
      cena = await testRender(<ConteudoMarkdown conteudo={markdown} tema={tema} />, {
        width: 72,
        height: 14,
      })
    })
    try {
      await cena.renderOnce()
      const quadro = cena.captureCharFrame()
      expect(quadro).toContain('Atenção')
      expect(quadro).not.toContain('**Atenção**')
      expect(quadro).toContain('painel (https://exemplo.test)')
      expect(quadro).toContain('bash · 1 linha')
      expect(quadro).toContain('make push')
      expect(quadro).not.toContain('1 make push')
    } finally {
      cena.renderer.destroy()
    }
  })
})
