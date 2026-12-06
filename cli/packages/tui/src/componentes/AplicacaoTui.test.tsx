import { describe, expect, it } from 'bun:test'
import { BarramentoDeEventosEmMemoria, VERSAO_DO_HIVECODE } from '@hivecode/core'
import { testRender } from '@opentui/react/test-utils'
import { AplicacaoTui } from '@tui/componentes/AplicacaoTui'
import { detectarCapacidadesDoTerminal } from '@tui/temas/detectarTerminal'
import { act } from 'react'

describe('AplicacaoTui (OpenTUI + React)', () => {
  it('renderiza_layout_base_reage_a_eventos_redimensionamento_e_ctrl_t', async () => {
    const barramento = new BarramentoDeEventosEmMemoria()
    const capacidades = detectarCapacidadesDoTerminal(
      { COLORTERM: 'truecolor', LANG: 'pt_BR.UTF-8' },
      { largura: 90, altura: 20 },
    )
    let encerrado = false

    let cena!: Awaited<ReturnType<typeof testRender>>
    await act(async () => {
      cena = await testRender(
        <AplicacaoTui
          barramento={barramento}
          capacidades={capacidades}
          provedorInicial="groq"
          modeloInicial="llama-3.3-70b"
          tituloInicialDaSessao="Sessão de teste"
          abaInicialId="aba-teste"
          comandos={[{ nome: 'ajuda', descricao: 'Ajuda', uso: '/ajuda' }]}
          aoEnviarEntrada={async () => ({ tipo: 'continuar', respostaFinal: 'Pronto' })}
          aoCriarAbaBackend={() => ({
            id: `aba-${Date.now()}`,
            titulo: 'Nova aba',
          })}
          aoEncerrar={() => {
            encerrado = true
          }}
        />,
        { width: 90, height: 20, exitOnCtrlC: false },
      )
    })

    try {
      await cena.renderOnce()
      const inicial = cena.captureCharFrame()
      expect(inicial).toContain(`Hivecode ${VERSAO_DO_HIVECODE}`)
      expect(inicial).toContain('Sessão de teste')
      expect(inicial).toContain('groq')
      expect(inicial).toContain('escuro')
      expect(inicial).toContain('Ctrl+T')
      expect(inicial).toContain('painel:off')

      await act(async () => {
        cena.mockInput.pressKey('b', { ctrl: true })
      })
      await cena.renderOnce()
      expect(cena.captureCharFrame()).toContain('painel:on')

      await act(async () => {
        barramento.emitir({ tipo: 'TextoRecebido', trecho: 'Resposta em streaming' })
      })
      await cena.renderOnce()
      expect(cena.captureCharFrame()).toContain('Resposta em streaming')

      await act(async () => {
        barramento.emitir({
          tipo: 'ArquivoAlterado',
          caminho: 'src/exemplo.ts',
          conteudoAnterior: 'const a = 1\n',
          conteudoNovo: 'const a = 2\n',
          criado: false,
        })
      })
      await cena.renderOnce()
      const comDiff = cena.captureCharFrame()
      expect(comDiff).toContain('src/exemplo.ts')
      expect(comDiff).toContain('diff:unif')

      await act(async () => {
        cena.mockInput.pressKey('g', { ctrl: true })
      })
      await cena.renderOnce()
      expect(cena.captureCharFrame()).toContain('diff:lado')

      await act(async () => {
        cena.mockInput.pressKey('t', { ctrl: true })
      })
      await cena.renderOnce()
      expect(cena.captureCharFrame()).toContain('claro')

      await act(async () => {
        cena.mockInput.pressKey('k', { ctrl: true })
      })
      await cena.renderOnce()
      expect(cena.captureCharFrame()).toContain('Paleta')
      expect(cena.captureCharFrame()).toContain('Enter executa')

      await act(async () => {
        cena.mockInput.pressKey('escape')
      })
      await cena.renderOnce()

      await act(async () => {
        cena.resize(52, 14)
      })
      await cena.renderOnce()
      const compacto = cena.captureCharFrame()
      expect(compacto).toContain(`Hivecode ${VERSAO_DO_HIVECODE}`)
      expect(compacto).not.toContain('Ctrl+T tema')

      await act(async () => {
        cena.mockInput.pressKey('c', { ctrl: true })
      })
      await cena.renderOnce()
      expect(encerrado).toBe(false)
      expect(cena.captureCharFrame()).toContain('Ctrl+C')

      await act(async () => {
        cena.mockInput.pressKey('c', { ctrl: true })
      })
      expect(encerrado).toBe(true)
    } finally {
      cena.renderer.destroy()
    }
  })

  it('renderiza_painel_de_aprovacao_sem_sobreposicao_com_atividade_e_previa_de_edicao', async () => {
    const barramento = new BarramentoDeEventosEmMemoria()
    const capacidades = detectarCapacidadesDoTerminal(
      { COLORTERM: 'truecolor', LANG: 'pt_BR.UTF-8' },
      { largura: 100, altura: 26 },
    )
    let ouvinteAprovacao:
      | ((pedido: {
          readonly acao: string
          readonly alvo: string
          readonly detalhe: string
        }) => void)
      | undefined

    let cena!: Awaited<ReturnType<typeof testRender>>
    await act(async () => {
      cena = await testRender(
        <AplicacaoTui
          barramento={barramento}
          capacidades={capacidades}
          provedorInicial="groq"
          modeloInicial="llama-3.3-70b"
          tituloInicialDaSessao="Sessão de aprovação"
          abaInicialId="aba-aprovacao"
          ponteDeAprovacao={{
            conectar: (ouvintes) => {
              ouvinteAprovacao = ouvintes.aoPedir
            },
            decidir: () => {},
          }}
          aoEnviarEntrada={async () => ({ tipo: 'continuar', respostaFinal: 'Pronto' })}
          aoCriarAbaBackend={() => ({ id: 'aba-2', titulo: 'Nova aba' })}
          aoEncerrar={() => {}}
        />,
        { width: 100, height: 26, exitOnCtrlC: false },
      )
    })

    try {
      await act(async () => {
        ouvinteAprovacao?.({
          acao: 'editarArquivo',
          alvo: 'web/features/home/Home.tsx',
          detalhe: [
            'Alteração (-1/+1 linhas)',
            '- const rotulo = "Modo escuro"',
            '+ const rotulo = "Modo claro"',
          ].join('\n'),
        })
      })
      await cena.renderOnce()
      const quadro = cena.captureCharFrame()
      expect(quadro).toContain('APROVAÇÃO NECESSÁRIA (editarArquivo)')
      expect(quadro).toContain('Alvo: web/features/home/Home.tsx')
      expect(quadro).toContain('Alteração (-1/+1 linhas)')
      expect(quadro).toContain('- const rotulo = "Modo escuro"')
      expect(quadro).toContain('+ const rotulo = "Modo claro"')
      expect(quadro).toContain('[s] Permitir uma vez')
      expect(quadro).toContain('Aguardando decisão acima')
    } finally {
      cena.renderer.destroy()
    }
  })
})
