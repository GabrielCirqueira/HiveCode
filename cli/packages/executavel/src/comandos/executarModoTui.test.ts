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
        const sinal = () => new AbortController().signal
        const abaId = opcoes.abaInicialId
        resultados.push(await opcoes.aoEnviarEntrada(abaId, '/tema claro', sinal()))
        resultados.push(await opcoes.aoEnviarEntrada(abaId, '/tema', sinal()))
        resultados.push(await opcoes.aoEnviarEntrada(abaId, '/modelo groq llama-4', sinal()))
        resultados.push(await opcoes.aoEnviarEntrada(abaId, 'olá agente', sinal()))
        resultados.push(await opcoes.aoEnviarEntrada(abaId, '/limpar', sinal()))
        resultados.push(await opcoes.aoEnviarEntrada(abaId, '/nova', sinal()))
        const nova = opcoes.aoCriarAbaBackend()
        resultados.push(await opcoes.aoEnviarEntrada(nova.id, '/sair', sinal()))
      })

      expect(codigo).toBe(0)
      expect(opcoesRecebidas?.provedorInicial).toBe('groq')
      expect(opcoesRecebidas?.modeloInicial).toBe('llama-3.3-70b')
      expect(opcoesRecebidas?.abaInicialId.length).toBeGreaterThan(0)
      expect(opcoesRecebidas?.comandos?.some((item) => item.nome === 'nova')).toBe(true)
      expect(typeof opcoesRecebidas?.sugerirArquivos).toBe('function')
      expect(typeof opcoesRecebidas?.aoCriarAbaBackend).toBe('function')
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
      expect(resultados[5]).toMatchObject({
        tipo: 'continuar',
        limpar: true,
        textoSistema: 'Nova sessão iniciada.',
      })
      expect(resultados[6]).toEqual({ tipo: 'encerrar' })
    } finally {
      aplicacao.encerrar()
      rmSync(base, { recursive: true, force: true })
    }
  })
})
