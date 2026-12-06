import { describe, expect, it } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { LoopDoAgente } from '@/aplicacao/agente/LoopDoAgente'
import { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
import { VerificadorDeProjeto } from '@/aplicacao/verificacao/VerificadorDeProjeto'
import { ConfiguracaoInvalida } from '@/dominio/erros/ConfiguracaoInvalida'
import {
  carregarConfiguracaoDeProjeto,
  validarConfiguracaoDeProjeto,
} from '@/infra/configuracao/arquivo/configuracaoDeProjetoEmArquivo'
import { FerramentaEditarArquivo } from '@/infra/ferramentas/escrita/FerramentaEditarArquivo'
import { detectarDependenciasAusentesNoArquivo } from '@/infra/ferramentas/suporte/verificarDependenciasDoArquivo'
import { BarramentoDeEventosFalso } from '@/suporte-de-testes/observabilidade/BarramentoDeEventosFalso'
import { ClienteDeProvedorFalso } from '@/suporte-de-testes/provedores/ClienteDeProvedorFalso'
import { ExecutorDeComandosFalso } from '@/suporte-de-testes/sistema/ExecutorDeComandosFalso'
import { SistemaDeArquivosFalso } from '@/suporte-de-testes/sistema/SistemaDeArquivosFalso'

describe('VerificadorDeProjeto, hivecode.json e dependencias ausentes', () => {
  it('valida_hivecode_json_e_desliga_verificacao_quando_arquivo_nao_existe', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'hivecode-proj-'))
    try {
      expect(carregarConfiguracaoDeProjeto(pasta)).toEqual({})
      writeFileSync(
        join(pasta, 'hivecode.json'),
        JSON.stringify({
          verificacao: { comandos: ['bun run verificar'], quando: 'apos_editar' },
          limiteDePassos: 30,
        }),
        'utf8',
      )
      const carregada = carregarConfiguracaoDeProjeto(pasta)
      expect(carregada.verificacao?.comandos).toEqual(['bun run verificar'])
      expect(carregada.verificacao?.rodadasDeCorrecao).toBe(2)
      expect(carregada.limiteDePassos).toBe(30)
      expect(() => validarConfiguracaoDeProjeto({ limiteDePassos: 500 })).toThrow(
        ConfiguracaoInvalida,
      )
    } finally {
      rmSync(pasta, { recursive: true, force: true })
    }
  })

  it('executa_verificacao_apos_edicao_e_devolve_falha_ao_modelo_para_correcao', async () => {
    const arquivos = new SistemaDeArquivosFalso({
      'package.json': JSON.stringify({ dependencies: { react: '^19.0.0' } }),
      'src/Home.tsx': 'export const Home = () => 1\n',
    })
    const editar = new FerramentaEditarArquivo({
      sistemaDeArquivos: arquivos,
      foiLidoNaSessao: () => true,
    })
    const executor = new ExecutorDeComandosFalso()
      .responderCom({
        codigoDeSaida: 1,
        saidaPadrao: '',
        saidaDeErro: 'erro de lint na linha 1',
        expirouTempoLimite: false,
        foiTruncado: false,
      })
      .responderCom({
        codigoDeSaida: 0,
        saidaPadrao: 'ok',
        saidaDeErro: '',
        expirouTempoLimite: false,
        foiTruncado: false,
      })
    const barramento = new BarramentoDeEventosFalso()
    const verificador = new VerificadorDeProjeto({
      configuracao: {
        comandos: ['make lint-all'],
        quando: 'apos_editar',
        tempoLimiteMs: 30_000,
        rodadasDeCorrecao: 2,
      },
      executorDeComandos: executor,
      barramentoDeEventos: barramento,
    })
    const cliente = new ClienteDeProvedorFalso('falso')
      .responderCom({
        texto: 'Editando',
        chamadas: [
          {
            id: 'c1',
            nome: 'editarArquivo',
            argumentos: {
              caminho: 'src/Home.tsx',
              textoAntigo: 'export const Home = () => 1',
              textoNovo: "import { motion } from 'framer-motion'\nexport const Home = () => 2",
            },
          },
        ],
      })
      .responderCom({ texto: 'Pronto inicial.', chamadas: [] })
      .responderCom({
        texto: 'Corrigindo',
        chamadas: [
          {
            id: 'c2',
            nome: 'editarArquivo',
            argumentos: {
              caminho: 'src/Home.tsx',
              textoAntigo: "import { motion } from 'framer-motion'\nexport const Home = () => 2",
              textoNovo: 'export const Home = () => 2',
            },
          },
        ],
      })
      .responderCom({ texto: 'Corrigido e verificado.', chamadas: [] })

    const loop = new LoopDoAgente({
      cliente,
      registroDeFerramentas: new RegistroDeFerramentas().registrar(editar),
      raizDoProjeto: '/projeto',
      barramentoDeEventos: barramento,
      verificadorDeProjeto: verificador,
    })

    const resultado = await loop.executar('atualize Home')
    expect(resultado.respostaFinal).toBe('Corrigido e verificado.')
    expect(resultado.resultadoDaVerificacao?.passou).toBe(true)
    expect(executor.comandosExecutados).toHaveLength(2)
    const msgEdicao = resultado.historico.find((m) => m.chamadaId === 'c1')
    expect(msgEdicao?.conteudo).toContain('framer-motion')
    expect(msgEdicao?.conteudo).toContain('package.json')
  })

  it('auto_detecta_tsconfig_conta_erros_tsc_e_anexa_falha_quando_correcao_esgota', async () => {
    const arquivos = new SistemaDeArquivosFalso({
      'cli/tsconfig.json': '{"compilerOptions":{}}',
      'cli/packages/tui/src/App.tsx': 'export const App = () => 1\n',
    })
    const editar = new FerramentaEditarArquivo({
      sistemaDeArquivos: arquivos,
      foiLidoNaSessao: () => true,
    })
    const saidaComOitoErros = Array.from(
      { length: 8 },
      (_, i) => `src/App.tsx(${i + 1},1): error TS2304: Cannot find name 'x${i}'.`,
    ).join('\n')
    const executor = new ExecutorDeComandosFalso().responderCom({
      codigoDeSaida: 2,
      saidaPadrao: saidaComOitoErros,
      saidaDeErro: '',
      expirouTempoLimite: false,
      foiTruncado: false,
    })
    const barramento = new BarramentoDeEventosFalso()
    const verificador = new VerificadorDeProjeto({
      configuracao: {
        comandos: [],
        quando: 'apos_editar',
        tempoLimiteMs: 30_000,
        rodadasDeCorrecao: 0,
      },
      executorDeComandos: executor,
      sistemaDeArquivos: arquivos,
      barramentoDeEventos: barramento,
    })
    const cliente = new ClienteDeProvedorFalso('falso')
      .responderCom({
        texto: 'Editando',
        chamadas: [
          {
            id: 'e1',
            nome: 'editarArquivo',
            argumentos: {
              caminho: 'cli/packages/tui/src/App.tsx',
              textoAntigo: 'export const App = () => 1',
              textoNovo: 'export const App = () => x0',
            },
          },
        ],
      })
      .responderCom({ texto: 'Implementado com sucesso.', chamadas: [] })

    const loop = new LoopDoAgente({
      cliente,
      registroDeFerramentas: new RegistroDeFerramentas().registrar(editar),
      raizDoProjeto: '/projeto',
      barramentoDeEventos: barramento,
      verificadorDeProjeto: verificador,
    })

    const resultado = await loop.executar('edite App.tsx')
    expect(executor.comandosExecutados[0]?.comando).toContain('tsc --noEmit -p cli/tsconfig.json')
    expect(resultado.resultadoDaVerificacao?.passou).toBe(false)
    expect(resultado.resultadoDaVerificacao?.errosEncontrados).toBe(8)
    expect(resultado.resultadoDaVerificacao?.resumo).toBe('verificação: 8 erros')
    expect(resultado.respostaFinal).toContain('verificação: 8 erros')
    expect(barramento.eventosEmitidos.some((e) => e.tipo === 'ErroOcorrido')).toBe(true)
  })

  it('ignora_path_aliases_do_tsconfig_e_dependencias_do_monorepo_sem_esconder_pacote_ausente', async () => {
    const arquivos = new SistemaDeArquivosFalso({
      'cli/tsconfig.json': JSON.stringify({
        compilerOptions: {
          paths: {
            '@/*': ['./packages/core/src/*'],
            '@tui/*': ['./packages/tui/src/*'],
            '@executavel/*': ['./packages/executavel/src/*'],
          },
        },
      }),
      'cli/package.json': JSON.stringify({ dependencies: { zod: '^4.0.0' } }),
      'cli/packages/tui/package.json': JSON.stringify({
        name: '@hivecode/tui',
        dependencies: { react: '^19.0.0' },
      }),
    })

    const codigo = [
      "import { calcularLayout } from '@tui/layout/calcularLayoutDoTerminal'",
      "import type { TemaDoHivecode } from '@tui/temas/TemaDoHivecode'",
      "import { z } from 'zod'",
      "import { useState } from 'react'",
      "import { algo } from 'pacote-fantasma'",
    ].join('\n')

    const ausentes = await detectarDependenciasAusentesNoArquivo(
      arquivos,
      'cli/packages/tui/src/componentes/AreaDeConversa.tsx',
      codigo,
    )
    expect(ausentes).toEqual(['pacote-fantasma'])
  })

  it('continua_execucao_quando_aoAtingirLimiteDePassos_autoriza_mais_passos', async () => {
    const arquivos = new SistemaDeArquivosFalso({ 'a.ts': 'export const a = 1\n' })
    const editar = new FerramentaEditarArquivo({
      sistemaDeArquivos: arquivos,
      foiLidoNaSessao: () => true,
    })
    const cliente = new ClienteDeProvedorFalso('falso')
      .responderCom({
        texto: 'Editando',
        chamadas: [
          {
            id: 'p1',
            nome: 'editarArquivo',
            argumentos: { caminho: 'a.ts', textoAntigo: 'a = 1', textoNovo: 'a = 2' },
          },
        ],
      })
      .responderCom({ texto: 'Concluído após extensão.', chamadas: [] })

    let pediuExtensao = false
    const loop = new LoopDoAgente({
      cliente,
      registroDeFerramentas: new RegistroDeFerramentas().registrar(editar),
      raizDoProjeto: '/projeto',
      limiteDePassos: 1,
      aoAtingirLimiteDePassos: async () => {
        pediuExtensao = true
        return 2
      },
    })

    const resultado = await loop.executar('atualize a.ts')
    expect(pediuExtensao).toBe(true)
    expect(resultado.respostaFinal).toBe('Concluído após extensão.')
    expect(resultado.passosExecutados).toBe(2)
  })
})
