import { describe, expect, it } from 'bun:test'
import type { EventoDoAgente } from '@/dominio/eventos/EventoDoAgente'
import { mapearEventoParaRegistro } from '@/dominio/sessao/mapearEventoParaRegistro'
import {
  EVENTOS_SEM_REGISTRO_DE_SESSAO,
  type TipoDeRegistroDeSessao,
} from '@/dominio/sessao/RegistroDeSessao'

const contexto = { sequencia: 4, instante: '2026-12-06T18:00:00.000Z' }

const casos: readonly {
  readonly evento: EventoDoAgente
  readonly tipo: TipoDeRegistroDeSessao | undefined
}[] = [
  { evento: { tipo: 'TextoRecebido', trecho: 'oi' }, tipo: undefined },
  { evento: { tipo: 'ProvedorEmUso', provedorId: 'groq', modelo: 'llama' }, tipo: undefined },
  { evento: { tipo: 'RespostaReiniciada' }, tipo: 'resposta_reiniciada' },
  {
    evento: { tipo: 'FerramentaIniciada', nome: 'lerArquivo', alvo: 'src/a.ts' },
    tipo: 'ferramenta_iniciada',
  },
  {
    evento: { tipo: 'FerramentaConcluida', nome: 'lerArquivo', sucesso: false, motivo: 'sumiu' },
    tipo: 'ferramenta_concluida',
  },
  {
    evento: {
      tipo: 'ProvedorTrocado',
      de: 'groq',
      para: 'mistral',
      modeloDe: 'a',
      modeloPara: 'b',
      motivo: 'limite',
      voltaEmSegundos: 40,
    },
    tipo: 'provedor_trocado',
  },
  {
    evento: { tipo: 'AprovacaoSolicitada', acao: 'executarComando', detalhe: 'rm -rf' },
    tipo: 'aprovacao',
  },
  {
    evento: {
      tipo: 'ArquivoAlterado',
      caminho: 'src/a.ts',
      conteudoAnterior: 'a',
      conteudoNovo: 'b',
      criado: false,
    },
    tipo: 'arquivo_alterado',
  },
  { evento: { tipo: 'ErroOcorrido', mensagem: 'caiu' }, tipo: 'erro_ocorrido' },
]

describe('mapearEventoParaRegistro', () => {
  it('cobre_todo_evento_com_tipo_ou_com_ignorado_documentado', () => {
    for (const caso of casos) {
      const registro = mapearEventoParaRegistro(caso.evento, contexto)
      expect(registro?.tipo).toBe(caso.tipo)
      if (registro) {
        expect(registro.sequencia).toBe(4)
        expect(registro.versaoDoFormato).toBe(1)
      }
    }
    expect(casos.filter((caso) => caso.tipo === undefined).map((caso) => caso.evento.tipo)).toEqual(
      [...EVENTOS_SEM_REGISTRO_DE_SESSAO],
    )
  })

  it('guarda_argumentos_diff_e_decisao_pendente', () => {
    const ferramenta = mapearEventoParaRegistro(
      { tipo: 'FerramentaIniciada', nome: 'lerArquivo', alvo: 'src/a.ts' },
      contexto,
    )
    expect(ferramenta?.tipo === 'ferramenta_iniciada' && ferramenta.dados.argumentos.alvo).toBe(
      'src/a.ts',
    )
    const arquivo = mapearEventoParaRegistro(
      {
        tipo: 'ArquivoAlterado',
        caminho: 'a.ts',
        conteudoAnterior: 'antes',
        conteudoNovo: 'depois',
        criado: true,
      },
      contexto,
    )
    expect(arquivo?.tipo === 'arquivo_alterado' && arquivo.dados.diff).toContain('antes')
    expect(arquivo?.tipo === 'arquivo_alterado' && arquivo.dados.diff).toContain('depois')
  })
})
