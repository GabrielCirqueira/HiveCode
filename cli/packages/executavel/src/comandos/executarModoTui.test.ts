import { describe, expect, it } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { executarModoTui } from '@executavel/comandos/executarModoTui'
import { montarAplicacao } from '@executavel/composicao/montarAplicacao'
import type { ClienteDeProvedor } from '@hivecode/core'
import type { OpcoesParaIniciarTui, ResultadoDeEnvioDaTui } from '@hivecode/tui'

describe('executarModoTui', () => {
  it('conecta_aplicacao_montada_aos_comandos_de_barra_tema_e_loop_da_tui', async () => {
    const base = mkdtempSync(join(tmpdir(), 'hivecode-tui-exec-'))
    const projeto = join(base, 'projeto')
    const home = join(base, 'home')
    mkdirSync(projeto, { recursive: true })
    mkdirSync(home, { recursive: true })
    writeFileSync(
      join(projeto, 'providers.json'),
      JSON.stringify({
        provedores: [
          {
            id: 'groq',
            urlBase: 'https://api.groq.com/openai/v1',
            modelo: 'llama-3.3-70b',
            variavelDaChave: 'GROQ_API_KEY',
            prioridade: 1,
            tipoDeCota: 'dia',
            privacidade: 'nao_treina',
            ligado: true,
          },
        ],
      }),
      'utf8',
    )
    writeFileSync(join(projeto, '.env'), 'GROQ_API_KEY=chave-teste-9999\n', 'utf8')

    const clienteFalso: ClienteDeProvedor = {
      id: 'falso',
      async conversar() {
        return { texto: 'Resposta pela TUI', chamadas: [] }
      },
    }

    const aplicacao = await montarAplicacao({
      diretorioDoProjeto: projeto,
      diretorioHome: home,
      clienteSubstituto: clienteFalso,
    })

    try {
      const resultados: ResultadoDeEnvioDaTui[] = []
      let opcoesRecebidas: OpcoesParaIniciarTui | undefined

      const codigo = await executarModoTui(aplicacao, async (opcoes) => {
        opcoesRecebidas = opcoes
        resultados.push(await opcoes.aoEnviarEntrada('/tema claro'))
        resultados.push(await opcoes.aoEnviarEntrada('/tema'))
        resultados.push(await opcoes.aoEnviarEntrada('/modelo groq llama-4'))
        resultados.push(await opcoes.aoEnviarEntrada('olá agente'))
        resultados.push(await opcoes.aoEnviarEntrada('/limpar'))
        resultados.push(await opcoes.aoEnviarEntrada('/sair'))
      })

      expect(codigo).toBe(0)
      expect(opcoesRecebidas?.provedorInicial).toBe('groq')
      expect(opcoesRecebidas?.modeloInicial).toBe('llama-3.3-70b')
      expect(resultados[0]).toEqual({
        tipo: 'continuar',
        tema: 'claro',
        textoSistema: 'Tema alterado para claro.',
      })
      expect(resultados[1]).toEqual({
        tipo: 'continuar',
        alternarTema: true,
        textoSistema: 'Alternando tema da interface.',
      })
      expect(resultados[2]).toMatchObject({
        tipo: 'continuar',
        provedorAtivo: 'groq',
        modeloAtivo: 'llama-4',
      })
      expect(resultados[3]).toMatchObject({
        tipo: 'continuar',
        respostaFinal: 'Resposta pela TUI',
      })
      expect(resultados[4]).toMatchObject({
        tipo: 'continuar',
        limpar: true,
      })
      expect(resultados[5]).toEqual({ tipo: 'encerrar' })
    } finally {
      aplicacao.encerrar()
      rmSync(base, { recursive: true, force: true })
    }
  })
})
