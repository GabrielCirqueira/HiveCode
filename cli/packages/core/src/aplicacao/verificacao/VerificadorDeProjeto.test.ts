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
})
