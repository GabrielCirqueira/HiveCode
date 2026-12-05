import { describe, expect, it } from 'bun:test'
import { z } from 'zod'
import { LoopDoAgente } from '@/aplicacao/agente/LoopDoAgente'
import {
  canonizarChamadaDeFerramenta,
  RegistroDeChamadasRepetidas,
} from '@/aplicacao/agente/RegistroDeChamadasRepetidas'
import { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
import { FerramentaBuscarArquivos } from '@/infra/ferramentas/busca/FerramentaBuscarArquivos'
import { FerramentaEditarArquivo } from '@/infra/ferramentas/escrita/FerramentaEditarArquivo'
import { FerramentaListarArquivos } from '@/infra/ferramentas/leitura/FerramentaListarArquivos'
import type { Ferramenta } from '@/portas/agente/Ferramenta'
import { BarramentoDeEventosFalso } from '@/suporte-de-testes/observabilidade/BarramentoDeEventosFalso'
import { ClienteDeProvedorFalso } from '@/suporte-de-testes/provedores/ClienteDeProvedorFalso'
import { SistemaDeArquivosFalso } from '@/suporte-de-testes/sistema/SistemaDeArquivosFalso'

describe('RegistroDeChamadasRepetidas e resiliencia de ferramentas', () => {
  it('canoniza_argumentos_ignorando_ordem_de_chaves_espacos_e_prefixo_de_caminho', () => {
    const a = canonizarChamadaDeFerramenta('listarArquivos', {
      limite: 10,
      caminho: './web/features/',
    })
    const b = canonizarChamadaDeFerramenta('listarArquivos', {
      caminho: 'web/features',
      limite: 10,
    })
    expect(a).toBe(b)

    const registro = new RegistroDeChamadasRepetidas()
    registro.registrar('listarArquivos', { caminho: 'web' }, { tipo: 'sucesso', saida: 'ok' })
    expect(registro.consultar('listarArquivos', { caminho: './web/' })).toMatchObject({
      tipo: 'repeticao_de_sucesso',
    })
    registro.registrar('editarArquivo', { caminho: 'a.ts' }, { tipo: 'sucesso', saida: 'editado' })
    expect(registro.consultar('listarArquivos', { caminho: 'web' })).toEqual({ tipo: 'permitir' })
  })

  it('evita_reexecutar_chamada_repetida_e_interrompe_em_5_falhas_seguidas', async () => {
    let execucoes = 0
    const ferramentaFalha: Ferramenta<{ readonly alvo: string }> = {
      nome: 'inspecionar',
      descricao: 'Inspeciona algo.',
      esquema: z.object({ alvo: z.string() }),
      async executar(args) {
        execucoes += 1
        return { tipo: 'falha_esperada', motivo: `pasta "${args.alvo}" não existe` }
      },
    }

    const cliente = new ClienteDeProvedorFalso('falso')
    for (let i = 0; i < 6; i++) {
      cliente.responderCom({
        texto: '',
        chamadas: [{ id: `c-${i}`, nome: 'inspecionar', argumentos: { alvo: 'web/src' } }],
      })
    }

    const barramento = new BarramentoDeEventosFalso()
    const loop = new LoopDoAgente({
      cliente,
      registroDeFerramentas: new RegistroDeFerramentas().registrar(ferramentaFalha),
      raizDoProjeto: '/projeto',
      barramentoDeEventos: barramento,
    })

    const resultado = await loop.executar('inspecione')
    expect(execucoes).toBe(1)
    expect(resultado.respostaFinal).toContain('5 falhas seguidas')
    expect(
      barramento.eventosEmitidos.some(
        (e) => e.tipo === 'FerramentaConcluida' && !e.sucesso && e.motivo?.includes('web/src'),
      ),
    ).toBe(true)
  })

  it('sugere_diretorio_pai_valida_glob_e_mostra_linha_parecida_em_edicao', async () => {
    const arquivos = new SistemaDeArquivosFalso({
      'web/features/Home.tsx': 'export function Home() {\n  const titulo = "Hive"\n}\n',
      'web/layouts/Main.tsx': 'export {}',
    })
    const listar = new FerramentaListarArquivos({ sistemaDeArquivos: arquivos })
    const resListar = await listar.executar({ caminho: 'web/inexistente' })
    expect(resListar.tipo).toBe('falha_esperada')
    if (resListar.tipo === 'falha_esperada') {
      expect(resListar.motivo).toContain('features/')
    }

    const buscar = new FerramentaBuscarArquivos({ sistemaDeArquivos: arquivos })
    const resGlob = await buscar.executar({ padrao: 'src/[invalido' })
    expect(resGlob.tipo).toBe('falha_esperada')
    if (resGlob.tipo === 'falha_esperada') {
      expect(resGlob.motivo).toContain('colchetes inválidos')
    }

    const editar = new FerramentaEditarArquivo({
      sistemaDeArquivos: arquivos,
      foiLidoNaSessao: () => true,
    })
    const resEditar = await editar.executar({
      caminho: 'web/features/Home.tsx',
      textoAntigo: 'const titulo = "Outro"',
      textoNovo: 'const titulo = "Novo"',
    })
    expect(resEditar.tipo).toBe('falha_esperada')
    if (resEditar.tipo === 'falha_esperada') {
      expect(resEditar.motivo).toContain('Linha mais parecida (2)')
    }
  })
})
