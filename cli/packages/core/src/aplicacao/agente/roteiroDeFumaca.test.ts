import { describe, expect, it } from 'bun:test'
import { LoopDoAgente } from '@/aplicacao/agente/LoopDoAgente'
import { RegistroDeFerramentas } from '@/aplicacao/agente/RegistroDeFerramentas'
import { PoolDeProvedores } from '@/aplicacao/pool/PoolDeProvedores'
import { ChaveDeProvedorInvalida } from '@/dominio/erros/ChaveDeProvedorInvalida'
import { ErroDeComunicacaoComProvedor } from '@/dominio/erros/ErroDeComunicacaoComProvedor'
import { LimiteDoProvedorAtingido } from '@/dominio/erros/LimiteDoProvedorAtingido'
import type { ConfiguracaoDeProvedor } from '@/dominio/provedores/Configuracao'
import { FerramentaEditarArquivo } from '@/infra/ferramentas/escrita/FerramentaEditarArquivo'
import { BarramentoDeEventosFalso } from '@/suporte-de-testes/observabilidade/BarramentoDeEventosFalso'
import { ClienteDeProvedorFalso } from '@/suporte-de-testes/provedores/ClienteDeProvedorFalso'
import { RepositorioDeEstadoDosProvedoresFalso } from '@/suporte-de-testes/provedores/RepositorioDeEstadoDosProvedoresFalso'
import { RelogioFalso } from '@/suporte-de-testes/sistema/RelogioFalso'
import { SistemaDeArquivosFalso } from '@/suporte-de-testes/sistema/SistemaDeArquivosFalso'

function config(id: string, prioridade: number): ConfiguracaoDeProvedor {
  return {
    id,
    urlBase: `https://api.${id}.local/v1`,
    modelo: `modelo-${id}`,
    variavelDaChave: `${id.toUpperCase()}_KEY`,
    prioridade,
    tipoDeCota: 'dia',
    privacidade: 'nao_treina',
    ligado: true,
  }
}

function montarLoopComEdicao(
  pool: PoolDeProvedores,
  arquivos: SistemaDeArquivosFalso,
  barramento: BarramentoDeEventosFalso,
): LoopDoAgente {
  const lidos = new Set<string>(['src/alvo.ts'])
  const editar = new FerramentaEditarArquivo({
    sistemaDeArquivos: arquivos,
    foiLidoNaSessao: (caminho) => lidos.has(caminho),
    aoAlterarArquivo: (alteracao) => {
      barramento.emitir({ tipo: 'ArquivoAlterado', ...alteracao })
    },
  })
  return new LoopDoAgente({
    cliente: pool,
    registroDeFerramentas: new RegistroDeFerramentas().registrar(editar),
    raizDoProjeto: '/projeto',
    promptDeSistema: 'Edite arquivos com precisão.',
    barramentoDeEventos: barramento,
  })
}

describe('roteiroDeFumaca (loop + pool + edição)', () => {
  it('edita_arquivo_real_via_ferramenta_apos_troca_por_429', async () => {
    const arquivos = new SistemaDeArquivosFalso({
      'src/alvo.ts': 'const valor = 1\n',
    })
    const barramento = new BarramentoDeEventosFalso()
    const primario = new ClienteDeProvedorFalso('groq').falharCom(
      LimiteDoProvedorAtingido.paraProvedor('groq', '2026-01-01T12:05:00.000Z'),
    )
    const reserva = new ClienteDeProvedorFalso('cerebras')
      .responderCom({
        texto: 'Vou editar.',
        chamadas: [
          {
            id: 'e1',
            nome: 'editarArquivo',
            argumentos: {
              caminho: 'src/alvo.ts',
              textoAntigo: 'const valor = 1',
              textoNovo: 'const valor = 2',
            },
          },
        ],
      })
      .responderCom({ texto: 'Arquivo atualizado.', chamadas: [] })

    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: config('groq', 1), cliente: primario },
        { configuracao: config('cerebras', 2), cliente: reserva },
      ],
      repositorioDeEstado: new RepositorioDeEstadoDosProvedoresFalso(),
      relogio: new RelogioFalso(Date.UTC(2026, 0, 1, 12, 0, 0)),
      barramentoDeEventos: barramento,
    })
    const loop = montarLoopComEdicao(pool, arquivos, barramento)
    const resultado = await loop.executar('troque valor para 2 em src/alvo.ts')

    expect(resultado.respostaFinal).toBe('Arquivo atualizado.')
    expect(await arquivos.lerTexto('src/alvo.ts')).toBe('const valor = 2\n')
    expect(barramento.eventosEmitidos).toContainEqual({
      tipo: 'ProvedorTrocado',
      de: 'groq',
      para: 'cerebras',
      modeloDe: 'modelo-groq',
      modeloPara: 'modelo-cerebras',
      motivo: 'limite',
      voltaEmSegundos: 300,
    })
    expect(
      barramento.eventosEmitidos.some(
        (evento) => evento.tipo === 'ArquivoAlterado' && evento.caminho === 'src/alvo.ts',
      ),
    ).toBe(true)
  })

  it('troca_provedor_em_chave_invalida_e_em_queda_de_rede', async () => {
    const barramento = new BarramentoDeEventosFalso()
    const invalido = new ClienteDeProvedorFalso('groq').falharCom(
      ChaveDeProvedorInvalida.paraProvedor('groq'),
    )
    const rede = new ClienteDeProvedorFalso('cerebras').falharCom(
      ErroDeComunicacaoComProvedor.falhaDeRede('cerebras', 'ECONNRESET'),
    )
    const reserva = new ClienteDeProvedorFalso('openrouter').responderCom({
      texto: 'Resposta após fallback.',
      chamadas: [],
    })
    const repositorio = new RepositorioDeEstadoDosProvedoresFalso()
    const pool = new PoolDeProvedores({
      entradas: [
        { configuracao: config('groq', 1), cliente: invalido },
        { configuracao: config('cerebras', 2), cliente: rede },
        { configuracao: config('openrouter', 3), cliente: reserva },
      ],
      repositorioDeEstado: repositorio,
      relogio: new RelogioFalso(),
      barramentoDeEventos: barramento,
    })
    const loop = new LoopDoAgente({
      cliente: pool,
      registroDeFerramentas: new RegistroDeFerramentas(),
      raizDoProjeto: '/projeto',
      barramentoDeEventos: barramento,
    })

    const resultado = await loop.executar('ping')
    expect(resultado.respostaFinal).toBe('Resposta após fallback.')
    expect(await repositorio.obter('groq')).toMatchObject({ situacao: 'inoperante' })
    expect(barramento.eventosEmitidos).toContainEqual({
      tipo: 'ProvedorTrocado',
      de: 'cerebras',
      para: 'openrouter',
      modeloDe: 'modelo-cerebras',
      modeloPara: 'modelo-openrouter',
      motivo: 'erro_temporario',
      voltaEmSegundos: 15,
    })
  })
})
