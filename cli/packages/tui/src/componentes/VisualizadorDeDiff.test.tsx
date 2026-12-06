import { describe, expect, it } from 'bun:test'
import { testRender } from '@opentui/react/test-utils'
import { ResumoDeEdicoes } from '@tui/componentes/ResumoDeEdicoes'
import { VisualizadorDeDiff } from '@tui/componentes/VisualizadorDeDiff'
import { gerarAlteracaoVisualDeArquivo } from '@tui/diff/gerarDiffDeArquivo'
import { detectarCapacidadesDoTerminal } from '@tui/temas/detectarTerminal'
import { obterTema } from '@tui/temas/obterTema'
import { act } from 'react'

describe('VisualizadorDeDiff e ResumoDeEdicoes (OpenTUI + React)', () => {
  it('renderiza_diff_unificado_lado_a_lado_fallback_estreito_e_resumo', async () => {
    const capacidades = detectarCapacidadesDoTerminal({
      COLORTERM: 'truecolor',
      LANG: 'pt_BR.UTF-8',
    })
    const tema = obterTema('escuro', capacidades)
    const alteracao = gerarAlteracaoVisualDeArquivo({
      caminho: 'src/preco.ts',
      conteudoAnterior: 'const taxa = 10\nexport { taxa }\n',
      conteudoNovo: 'const taxa = 15\nexport { taxa }\n',
      criado: false,
    })

    let cenaUnificada!: Awaited<ReturnType<typeof testRender>>
    await act(async () => {
      cenaUnificada = await testRender(
        <box flexDirection="column">
          <ResumoDeEdicoes alteracoes={[alteracao]} tema={tema} />
          <VisualizadorDeDiff
            alteracao={alteracao}
            modo="unificado"
            larguraDisponivel={90}
            tema={tema}
          />
        </box>,
        { width: 90, height: 18 },
      )
    })

    try {
      await cenaUnificada.renderOnce()
      const quadro = cenaUnificada.captureCharFrame()
      expect(quadro).toContain('1 arquivo alterado')
      expect(quadro).toContain('src/preco.ts (editado)')
      expect(quadro).toContain('+1 -1')
      expect(quadro).toContain('unificado')
      expect(quadro).toContain('1    │ - const taxa = 10')
      expect(quadro).toContain('   1 │ + const taxa = 15')
      expect(quadro).toContain('2  2 │   export { taxa }')
    } finally {
      cenaUnificada.renderer.destroy()
    }

    let cenaSplit!: Awaited<ReturnType<typeof testRender>>
    await act(async () => {
      cenaSplit = await testRender(
        <VisualizadorDeDiff
          alteracao={alteracao}
          modo="lado_a_lado"
          larguraDisponivel={120}
          tema={tema}
        />,
        { width: 120, height: 12 },
      )
    })

    try {
      await cenaSplit.renderOnce()
      const quadroSplit = cenaSplit.captureCharFrame()
      expect(quadroSplit).toContain('lado a lado')
      expect(quadroSplit).toContain('const taxa = 10')
      expect(quadroSplit).toContain('const taxa = 15')
    } finally {
      cenaSplit.renderer.destroy()
    }

    let cenaEstreita!: Awaited<ReturnType<typeof testRender>>
    await act(async () => {
      cenaEstreita = await testRender(
        <VisualizadorDeDiff
          alteracao={alteracao}
          modo="lado_a_lado"
          larguraDisponivel={60}
          tema={tema}
        />,
        { width: 60, height: 12 },
      )
    })

    try {
      await cenaEstreita.renderOnce()
      expect(cenaEstreita.captureCharFrame()).toContain('unificado')
    } finally {
      cenaEstreita.renderer.destroy()
    }
  })
})
