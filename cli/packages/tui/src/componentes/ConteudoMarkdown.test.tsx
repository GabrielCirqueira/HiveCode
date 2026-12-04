import { describe, expect, it } from 'bun:test'
import { testRender } from '@opentui/react/test-utils'
import { ConteudoMarkdown } from '@tui/componentes/ConteudoMarkdown'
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
      expect(quadro).toContain('Corrigido com sucesso em  src/app.ts')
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
})
